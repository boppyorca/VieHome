export interface VietBank {
  bin: string;
  shortName: string;
  name: string;
  code: string;
  deeplinkAppId?: string;
}

/**
 * Full Napas BIN directory matching Phiếu Trọ's BankPicker.
 */
export const VIET_BANKS: VietBank[] = [
  { bin: '970436', shortName: 'Vietcombank', code: 'VCB', deeplinkAppId: 'vcb', name: 'Ngân hàng TMCP Ngoại Thương Việt Nam' },
  { bin: '970407', shortName: 'Techcombank', code: 'TCB', deeplinkAppId: 'tcb', name: 'Ngân hàng TMCP Kỹ thương Việt Nam' },
  { bin: '970422', shortName: 'MBBank', code: 'MB', deeplinkAppId: 'mb', name: 'Ngân hàng TMCP Quân đội' },
  { bin: '970415', shortName: 'VietinBank', code: 'ICB', deeplinkAppId: 'icb', name: 'Ngân hàng TMCP Công Thương Việt Nam' },
  { bin: '970418', shortName: 'BIDV', code: 'BIDV', deeplinkAppId: 'bidv', name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam' },
  { bin: '970405', shortName: 'Agribank', code: 'VBA', deeplinkAppId: 'vba', name: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam' },
  { bin: '970416', shortName: 'ACB', code: 'ACB', deeplinkAppId: 'acb', name: 'Ngân hàng TMCP Á Châu' },
  { bin: '970432', shortName: 'VPBank', code: 'VPB', deeplinkAppId: 'vpb', name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng' },
  { bin: '970423', shortName: 'TPBank', code: 'TPB', deeplinkAppId: 'tpb', name: 'Ngân hàng TMCP Tiên Phong' },
  { bin: '970403', shortName: 'Sacombank', code: 'STB', deeplinkAppId: 'stb', name: 'Ngân hàng TMCP Sài Gòn Thương Tín' },
  { bin: '970437', shortName: 'HDBank', code: 'HDB', deeplinkAppId: 'hdb', name: 'Ngân hàng TMCP Phát triển TP.HCM' },
  { bin: '970441', shortName: 'VIB', code: 'VIB', deeplinkAppId: 'vib', name: 'Ngân hàng TMCP Quốc tế Việt Nam' },
  { bin: '970443', shortName: 'SHB', code: 'SHB', deeplinkAppId: 'shb', name: 'Ngân hàng TMCP Sài Gòn – Hà Nội' },
  { bin: '970431', shortName: 'Eximbank', code: 'EIB', deeplinkAppId: 'eib', name: 'Ngân hàng TMCP Xuất Nhập khẩu Việt Nam' },
  { bin: '970426', shortName: 'MSB', code: 'MSB', deeplinkAppId: 'msb', name: 'Ngân hàng TMCP Hàng Hải Việt Nam' },
  { bin: '970448', shortName: 'OCB', code: 'OCB', deeplinkAppId: 'ocb', name: 'Ngân hàng TMCP Phương Đông' },
  { bin: '970449', shortName: 'LPBank', code: 'LPB', deeplinkAppId: 'lpb', name: 'Ngân hàng TMCP Lộc Phát Việt Nam' },
  { bin: '970440', shortName: 'SeABank', code: 'SEAB', deeplinkAppId: 'seab', name: 'Ngân hàng TMCP Đông Nam Á' },
  { bin: '970425', shortName: 'ABBank', code: 'ABB', name: 'Ngân hàng TMCP An Bình' },
  { bin: '970428', shortName: 'NamABank', code: 'NAB', name: 'Ngân hàng TMCP Nam Á' },
  { bin: '970409', shortName: 'BacABank', code: 'BAB', name: 'Ngân hàng TMCP Bắc Á' },
  { bin: '970427', shortName: 'VietABank', code: 'VAB', name: 'Ngân hàng TMCP Việt Á' },
  { bin: '970419', shortName: 'NCB', code: 'NCB', name: 'Ngân hàng TMCP Quốc Dân' },
  { bin: '970452', shortName: 'KienlongBank', code: 'KLB', name: 'Ngân hàng TMCP Kiên Long' },
  { bin: '970433', shortName: 'VietBank', code: 'VIETBANK', name: 'Ngân hàng TMCP Việt Nam Thương Tín' },
  { bin: '970454', shortName: 'BVBank', code: 'BVB', name: 'Ngân hàng TMCP Bản Việt' },
  { bin: '970400', shortName: 'SaigonBank', code: 'SGICB', name: 'Ngân hàng TMCP Sài Gòn Công Thương' },
  { bin: '970429', shortName: 'SCB', code: 'SCB', name: 'Ngân hàng TMCP Sài Gòn' },
  { bin: '970430', shortName: 'PGBank', code: 'PGB', name: 'Ngân hàng TMCP Thịnh vượng và Phát triển' },
  { bin: '970438', shortName: 'BaoVietBank', code: 'BVB2', name: 'Ngân hàng TMCP Bảo Việt' },
  { bin: '970412', shortName: 'PVcomBank', code: 'PVCB', name: 'Ngân hàng TMCP Đại Chúng Việt Nam' },
  { bin: '970406', shortName: 'DongABank', code: 'DOB', name: 'Ngân hàng TMCP Đông Á' },
  { bin: '970408', shortName: 'GPBank', code: 'GPB', name: 'Ngân hàng TMCP Dầu Khí Toàn Cầu' },
  { bin: '970414', shortName: 'OceanBank (MBV)', code: 'OJB', name: 'Ngân hàng TMCP Đại Dương' },
  { bin: '970421', shortName: 'VRB', code: 'VRB', name: 'Ngân hàng Liên doanh Việt – Nga' },
  { bin: '970434', shortName: 'Indovina', code: 'IVB', name: 'Ngân hàng TNHH Indovina' },
  { bin: '970424', shortName: 'ShinhanBank', code: 'SHBVN', name: 'Ngân hàng TNHH MTV Shinhan Việt Nam' },
  { bin: '970457', shortName: 'WooriBank', code: 'WVN', name: 'Ngân hàng TNHH MTV Woori Việt Nam' },
  { bin: '970458', shortName: 'UOB', code: 'UOB', name: 'Ngân hàng TNHH MTV United Overseas Bank' },
  { bin: '970442', shortName: 'HongLeong', code: 'HLBVN', name: 'Ngân hàng TNHH MTV Hong Leong Việt Nam' },
];

export function findBankByBin(bin: string | null | undefined): VietBank | undefined {
  if (!bin) return undefined;
  return VIET_BANKS.find((b) => b.bin === bin);
}
