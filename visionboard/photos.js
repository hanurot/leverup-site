/* Ảnh miễn phí từ Unsplash (unsplash.com/license). a: lĩnh vực, t: tông màu (b xanh biển, g xanh lá). */
export const PHOTOS=[
['1744686959591-eaaec00c999c','career','b','Bàn dựng video nhìn từ trên'],
['1532714502214-581d998d4c64','health','g','Chạy bộ trên đường rừng sương mù'],
['1783490244502-cd5f236e3780','money','b','Biệt thự có hồ bơi ban đêm'],
['1627244714766-94dab62ed964','career','b','Editor ngồi dựng video ban đêm'],
['1780203938338-4b9f87d5a91b','travel','b','Cầu Ba Son buổi tối'],
['1623428187969-5da2dcea5ebf','health','g','Bữa ăn đủ chất'],
['1780322179791-145da77143f7','money','b','Lái xe ban đêm'],
['1603561128926-9a7ff92e77ad','money','g','Góc phòng có ghế xanh lá'],
['1617085698366-21efd98b43e5','career','b','Máy quay đang ghi hình'],
['1565444007614-6b38c78224df','travel','b','Mây nhìn từ cửa sổ máy bay'],
['1587135991058-8816b028691f','learn','g','Viết vào sổ tay'],
['1699811250840-ccdc93e869f0','people','b','Cắm trại cùng bạn bè'],
['1574717025058-2f8737d2e2b7','career','b','Timeline trên màn hình'],
['1662589536685-9aa2333e24ad','health','g','Con đường giữa rừng cây lớn'],
['1564078516393-cf04bd966897','money','g','Phòng khách trần cao'],
['1723740020886-1fb3f1805a16','learn','b','Cuốn sổ và cây bút'],
['1625244751072-93f1fa7cfe08','travel','b','Ngắm hoàng hôn trên máy bay'],
['1611201584823-1413d47fdff6','career','g','Bàn chỉnh màu phim'],
['1793105073456-925a7d1027ef','people','g','Ngôi nhà gỗ dưới trời sao'],
['1694347211886-03c47ce89c73','self','g','Đường cong trong rừng thông'],
['1600888549650-4b36ee13a7b5','career','b','Máy ảnh trên gimbal'],
['1611599537845-1c7aca0091c0','health','g','Bữa tối có cá nướng'],
['1768295981542-ec39b49b4f71','travel','b','Thành phố ban đêm nhìn từ trên cao'],
['1703967620345-a9d07d7dabd2','money','b','Ngôi nhà sáng đèn'],
['1766514855618-5221f47c0241','self','b','Mây hồng lúc bình minh'],
['1793670031873-784f460dcff8','money','g','Vô lăng xe']
].map(([id,a,t,alt])=>({id,a,t,alt}));
export const HERO='1780203938321-8d4869e0358f';
export const src=(id,w=640)=>`https://images.unsplash.com/photo-${id}?w=${w}&q=72&auto=format&fit=crop`;
