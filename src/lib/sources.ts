export interface Source {
  title: string;
  publisher: string;
  date: string;
  url: string;
  verified: boolean;
}

export const SOURCES = {
  vpbankRates: { title: 'Biểu lãi suất huy động VND khách hàng cá nhân (mục 1 kênh Online, mục 10 Hũ mục tiêu)', publisher: 'VPBank', date: '2/11/2026', url: 'https://www.vpbank.com.vn/-/media/vpbank-latest/tai-lieu-bieu-mau/lai-suat-huy-dong/khcn/2026/2.-20261102-Phu-luc-BLS-niem-yet.pdf', verified: true },
  vpbankRates20260923: { title: 'Biểu lãi suất huy động VND khách hàng cá nhân (mục 10 Hũ mục tiêu)', publisher: 'VPBank', date: '23/9/2026', url: 'https://www.vpbank.com.vn/-/media/vpbank-latest/tai-lieu-bieu-mau/lai-suat-huy-dong/khcn/2.-20260923-Phu-luc-BLS-niem-yet--2-.pdf', verified: true },
  vpbankRates20261012: { title: 'Biểu lãi suất huy động VND khách hàng cá nhân (mục 10 Hũ mục tiêu)', publisher: 'VPBank', date: '12/10/2026', url: 'https://www.vpbank.com.vn/-/media/vpbank-latest/tai-lieu-bieu-mau/lai-suat-huy-dong/rb/2.-20261012-Phu-luc-BLS-niem-yet--1-.pdf', verified: true },
  vpbankRates20261020: { title: 'Biểu lãi suất huy động VND khách hàng cá nhân (mục 10 Hũ mục tiêu)', publisher: 'VPBank', date: '20/10/2026', url: 'https://www.vpbank.com.vn/-/media/vpbank-latest/tai-lieu-bieu-mau/lai-suat-huy-dong/khcn/2026/2.-20261020-Phu-luc-BLS-niem-yet.pdf', verified: true },
  vpbankRates20261024: { title: 'Biểu lãi suất huy động VND khách hàng cá nhân (mục 10 Hũ mục tiêu)', publisher: 'VPBank', date: '24/10/2026', url: 'https://www.vpbank.com.vn/-/media/vpbank-latest/tai-lieu-bieu-mau/lai-suat-huy-dong/khcn/2026/2.-20261024-Phu-luc-BLS-niem-yet.pdf', verified: true },
  vpbankRates20261114: { title: 'Biểu lãi suất huy động VND khách hàng cá nhân (mục 10 Hũ mục tiêu)', publisher: 'VPBank', date: '14/11/2026', url: 'https://www.vpbank.com.vn/-/media/vpbank-latest/tai-lieu-bieu-mau/lai-suat-huy-dong/khcn/2026/2.-20261114-Phu-luc-BLS-niem-yet.pdf', verified: true },
  vpbankRates20261126: { title: 'Biểu lãi suất huy động VND khách hàng cá nhân (mục 10 Hũ mục tiêu)', publisher: 'VPBank', date: '26/11/2026', url: 'https://www.vpbank.com.vn/-/media/vpbank-latest/tai-lieu-bieu-mau/lai-suat-huy-dong/khcn/2026/2.-20261126-Phu-luc-BLS-niem-yet.pdf', verified: true },
  vpbankHuMucTieu: { title: 'Tiền gửi có kỳ hạn Hũ Mục Tiêu', publisher: 'VPBank', date: '12/9/2026', url: 'https://www.vpbank.com.vn/ca-nhan/tiet-kiem/tien-gui-co-ky-han-hu-muc-tieu', verified: true },
  vpbankAgreement: { title: 'Thỏa thuận tiền gửi có kỳ hạn (công thức tính lãi theo số dư từng ngày)', publisher: 'VPBank, kênh Cake', date: '7/2023', url: 'https://img.cake.vn/2023/07/a1f52775-thoa-thuan-tien-gui-co-ky-han-update-t07.2023.pdf', verified: true },
  cakeRates: { title: 'Tiền gửi tiêu chuẩn, biểu lãi suất', publisher: 'Cake by VPBank', date: '21/10/2026', url: 'https://cake.vn/tien-gui/tien-gui-tieu-chuan', verified: true },
  cakePromo: { title: 'Thể lệ "Bạn Thân Tiết Kiệm, Cộng Lãi Bậc Thang +2.2%/năm" (+1,8% cho 5 triệu đến dưới 200 triệu, kỳ hạn 6–18 tháng)', publisher: 'Cake by VPBank', date: '1/11/2026', url: 'https://static.cake.vn/homepage/20261028_The_le_chuong_trinh_Mass_TD_11_2026_7d4ca3c841/20261028_The_le_chuong_trinh_Mass_TD_11_2026_7d4ca3c841.pdf', verified: true },
  ocbRates: { title: 'Bảng lãi suất tiền gửi khách hàng cá nhân VND', publisher: 'OCB', date: '6/11/2026', url: 'https://webocb-api.ocb.com.vn/Resources/Files/20261106091027_3-06.11.2026-bang-lai-suat-tien-gui-khcnvn-web-vnd.pdf', verified: true },
  cbbankNews: { title: 'Lãi suất ngân hàng ngày 10/11: gửi tiết kiệm với mức trên 7% tại ngân hàng nào', publisher: 'VietnamPlus (tin tổng hợp, chưa đối chiếu biểu chính thức)', date: '10/11/2026', url: 'https://www.vietnamplus.vn/lai-suat-ngan-hang-ngay-1011-gui-tiet-kiem-voi-muc-tren-7-tai-ngan-hang-nao-post1147307.vnp', verified: false },
} satisfies Record<string, Source>;

export type SourceId = keyof typeof SOURCES;

export interface Reference {
  title: string;
  note: string;
  url: string;
}

export const LEGAL_REFERENCES: Reference[] = [
  { title: 'Thông tư 14/2017/TT-NHNN', note: 'Phương pháp tính lãi: $\\dfrac{\\sum (\\text{số dư} \\times \\text{số ngày} \\times \\text{lãi suất})}{365}$, năm 365 ngày.', url: 'https://caselaw.vn/van-ban-phap-luat/308528-thong-tu-14-2017-tt-nhnn-ve-quy-dinh-phuong-phap-tinh-lai-trong-hoat-dong-nhan-tien-gui-cap-tin-dung-giua-to-chuc-tin-dung-voi-khach-hang-do-ngan-hang-nha-nuoc-viet-nam-ban-hanh' },
  { title: 'Thông tư 48/2018/TT-NHNN', note: 'Tiền gửi tiết kiệm. Kỳ hạn và sản phẩm do từng ngân hàng quy định.', url: 'https://luatvietnam.vn/tai-chinh/thong-tu-48-2018-tt-nhnn-quy-dinh-ve-tien-gui-tiet-kiem-170166-d1.html' },
  { title: 'Thông tư 49/2018/TT-NHNN', note: 'Tiền gửi có kỳ hạn.', url: 'https://luatvietnam.vn/tai-chinh/thong-tu-49-2018-tt-nhnn-quy-dinh-ve-tien-gui-co-ky-han-170167-d1.html' },
  { title: 'Thông tư 04/2022/TT-NHNN', note: 'Rút trước hạn: lãi tối đa bằng lãi không kỳ hạn thấp nhất.', url: 'https://luatvietnam.vn/tai-chinh/thong-tu-04-2022-tt-nhnn-ngan-hang-nha-nuoc-viet-nam-222809-d1.html' },
  { title: 'Quyết định 2411/QĐ-NHNN', note: 'Trần lãi suất: 0,5% dưới 1 tháng, 4,75% từ 1 đến dưới 6 tháng. Từ 6 tháng trở lên, ngân hàng tự quyết định.', url: 'https://vnba.org.vn/vi/ngan-hang-nha-nuoc-ban-hanh-cac-quyet-dinh-ve-lai-suat-tien-gui-15970.htm' },
  { title: 'Luật Bảo hiểm tiền gửi 111/2025/QH15 và Thông tư 05/2026/TT-NHNN', note: 'Từ 13/7/2026, hạn mức chi trả bảo hiểm là 350 triệu đồng mỗi người tại mỗi ngân hàng.', url: 'https://thitruongtaichinhtiente.vn/nang-han-muc-tra-bao-hiem-tien-gui-toi-da-len-350-trieu-dong-tu-ngay-13-7-2026-84306.html' },
  { title: 'Nghị định 19/2019/NĐ-CP', note: 'Họ, hụi, biêu, phường. Lãi không vượt quá 20%/năm (Điều 21).', url: 'https://hethongphapluat.com/nghi-dinh-19-2019-nd-cp-ve-ho-hui-bieu-phuong.html' },
];
