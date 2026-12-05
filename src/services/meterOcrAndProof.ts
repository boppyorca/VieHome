import * as ImageManipulator from 'expo-image-manipulator';
import { getSupabaseClient } from '@/services/supabase';

const MAX_RETAINED_OBJECTS_PER_ROOM = 12; // 6 cycles x 2 meters

export interface CompressedMeterPhoto {
  uri: string;
  base64: string | null;
}

export async function compressMeterPhoto(localUri: string): Promise<CompressedMeterPhoto> {
  try {
    const result = await ImageManipulator.manipulateAsync(
      localUri,
      [{ resize: { width: 1024 } }],
      {
        compress: 0.6,
        format: ImageManipulator.SaveFormat.JPEG,
        base64: true,
      }
    );
    return {
      uri: result.uri,
      base64: result.base64 ?? null,
    };
  } catch {
    return { uri: localUri, base64: null };
  }
}

export async function extractMeterDigitsWithOcr(
  imageBase64: string | null,
  meterType: 'electric' | 'water'
): Promise<{ reading: number | null; error: string | null }> {
  if (!imageBase64) {
    return { reading: null, error: null };
  }
  const client = getSupabaseClient();
  if (!client) {
    return { reading: null, error: null };
  }
  try {
    const { data, error } = await client.functions.invoke('meter-ocr', {
      body: { imageBase64, mimeType: 'image/jpeg', meterType },
    });
    if (error) {
      return { reading: null, error: error.message };
    }
    const reading =
      data && typeof data.reading === 'number' && Number.isFinite(data.reading)
        ? data.reading
        : null;
    return { reading, error: null };
  } catch (e) {
    return { reading: null, error: e instanceof Error ? e.message : 'OCR failed' };
  }
}

export async function uploadMeterProofAndCleanup(params: {
  userId: string;
  roomId: string;
  cycleId: string;
  meterType: 'electric' | 'water';
  compressedUri: string;
}): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const folder = `${params.userId}/${params.roomId}`;
  const path = `${folder}/${params.cycleId}_${params.meterType}.jpg`;

  try {
    const response = await fetch(params.compressedUri);
    const arrayBuffer = await response.arrayBuffer();

    const { error: uploadError } = await client.storage
      .from('meter-proofs')
      .upload(path, arrayBuffer, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (uploadError) {
      return null;
    }

    const { data: listed } = await client.storage.from('meter-proofs').list(folder, {
      limit: 50,
      sortBy: { column: 'created_at', order: 'desc' },
    });

    if (listed && listed.length > MAX_RETAINED_OBJECTS_PER_ROOM) {
      const toDelete = listed
        .slice(MAX_RETAINED_OBJECTS_PER_ROOM)
        .map((item) => `${folder}/${item.name}`);
      if (toDelete.length > 0) {
        await client.storage.from('meter-proofs').remove(toDelete);
      }
    }

    return path;
  } catch {
    return null;
  }
}
