const roomDecisionsData: Record<string, { vi: string; en: string; alternative: string }> = {
  "anh-kim-hotel/standard-double": {
    "vi": "Nếu ưu tiên phòng nhỏ gọn để nghỉ sau khi ra ngoài, Standard Double không cửa sổ là lựa chọn để so sánh theo giá ngày ở. Nếu muốn có cửa sổ hoặc nhiều khoảng trống hơn cho hành lý, xem phòng Double có cửa sổ 18 m² thay vì mặc định mọi phòng đôi có cùng bố trí.",
    "en": "A compact windowless Standard Double can suit travellers spending much of the day out. If a window or more luggage space matters, compare the 18 m² Double with Window rather than assuming all double rooms share the same layout.",
    "alternative": "deluxe-double"
  },
  "anh-kim-hotel/deluxe-double": {
    "vi": "Hạng Double có cửa sổ dành cho tối đa hai khách, rộng hơn Standard Double 12 m². Nếu đi ba hoặc bốn người và muốn ở chung, so sánh phòng Family thay vì tự tăng số khách của phòng đôi.",
    "en": "This windowed double for up to two guests offers more floor space than the 12 m² Standard Double. For three or four people sharing, compare the Family room rather than exceeding the double room occupancy.",
    "alternative": "family-room"
  },
  "anh-kim-hotel/family-room": {
    "vi": "Hai giường đôi phù hợp để gia đình hoặc nhóm tối đa bốn người cân nhắc ở chung. Nếu chỉ đi hai người và ưu tiên một giường cùng cửa sổ, so sánh Double có cửa sổ. Xác nhận hướng nhìn của phòng được bố trí nếu đây là yêu cầu quan trọng.",
    "en": "Two double beds offer a sharing option for up to four guests. For two travellers prioritising one bed and a window, compare the Double with Window. Confirm the actual outlook if it matters to your booking.",
    "alternative": "deluxe-double"
  },
  "anh-kim-hotel/deluxe double": {
    "vi": "Nếu ban công là tiêu chí lựa chọn, xác nhận phòng đúng hạng và cách sử dụng không gian này trước khi đặt. So sánh Double có cửa sổ nếu chỉ cần cửa sổ và không ưu tiên ban công; loại giường của hạng ban công cần được cơ sở xác nhận.",
    "en": "If a balcony is a priority, confirm the exact category and outdoor-space arrangement. Compare the Double with Window if a window is sufficient. Ask the property to confirm the balcony category bed arrangement.",
    "alternative": "deluxe-double"
  },
  "ae-guesthouse/standard-room": {
    "vi": "Studio không cửa sổ phù hợp để cân nhắc theo ngân sách và thời gian dự định ở trong phòng. Nếu cần cửa sổ và diện tích rộng hơn, so sánh Double có cửa sổ 18 m²; tên Studio không xác nhận có bếp.",
    "en": "Compare the windowless Studio against your budget and time spent indoors. For a window and more floor space, review the 18 m² Double with Window. The Studio name does not establish a kitchen.",
    "alternative": "deluxe-windown"
  },
  "ae-guesthouse/family-room": {
    "vi": "Cấu hình một giường đôi và một giường đơn dành cho tối đa ba khách. Nếu chỉ đi hai người, so sánh phòng đôi có ban công hoặc cửa sổ; báo rõ số người lớn và trẻ em để xác nhận cách bố trí.",
    "en": "One double and one single bed suit up to three guests. Two travellers can compare the balcony or windowed double categories. Provide adult and child counts when confirming arrangements.",
    "alternative": "double-balcony"
  },
  "ae-guesthouse/double-balcony": {
    "vi": "Phòng đôi có ban công là lựa chọn khi muốn cân nhắc thêm không gian ngoài phòng. Nếu cửa sổ đã đáp ứng nhu cầu, so sánh phòng Double có cửa sổ; hỏi về vị trí phòng và tiếng ồn nếu cần ngủ sớm trong khu Bùi Viện.",
    "en": "Compare this category if balcony space matters. If a window meets your needs, also review the Double with Window. Ask about room placement and noise if you sleep early in the Bui Vien area.",
    "alternative": "deluxe-windown"
  },
  "ae-guesthouse/deluxe-windown": {
    "vi": "So với Studio không cửa sổ, hạng này có cửa sổ và diện tích công bố lớn hơn. Nếu muốn ban công, cần chọn đúng hạng Double có ban công thay vì suy ra từ đặc điểm cửa sổ.",
    "en": "Compared with the windowless Studio, this category has a window and a larger listed floor area. If you want a balcony, compare the separate Double with Balcony rather than assuming a window implies outdoor space.",
    "alternative": "double-balcony"
  },
  "ae-guesthouse/eco-double": {
    "vi": "Chọn theo báo giá thực tế cho ngày ở và các yêu cầu quan trọng của bạn. Tên hạng tiết kiệm không xác nhận phòng có cửa sổ; nếu cửa sổ là điều kiện bắt buộc, hãy so sánh phòng Double có cửa sổ trước khi đặt.",
    "en": "Compare the actual quote for your dates and confirm your essential requirements. Economy does not establish a window arrangement. If a window is essential, compare the Double with Window before booking.",
    "alternative": "deluxe-windown"
  },
  "huyen-house/cozy-room": {
    "vi": "Hạng Cozy dành cho một khách và có diện tích nhỏ gọn. Nếu đi hai người hoặc mang nhiều hành lý, so sánh Deluxe Double thay vì đặt thêm khách vào phòng đơn; trao đổi trước nếu cần học hoặc làm việc trong phòng.",
    "en": "The compact Cozy category is for one guest. For two people or more luggage, compare the Deluxe Double rather than adding a guest to the solo room. Discuss any indoor study or work requirements in advance.",
    "alternative": "family-house"
  },
  "huyen-house/family-house": {
    "vi": "Deluxe Double có một giường đôi cho tối đa hai người, không phải phòng nhiều giường cho nhóm đông. Nếu đi một mình và ưu tiên không gian nhỏ gọn, cân nhắc Cozy; xác nhận trước nếu cần hai giường riêng.",
    "en": "The Deluxe Double has one double bed for up to two people, not multiple beds for a larger group. Solo travellers can compare the compact Cozy. Confirm in advance if separate beds are essential.",
    "alternative": "cozy-room"
  },
  "huyenhomestay/private-room": {
    "vi": "Phòng đôi có cửa sổ dành cho tối đa hai khách. Nếu đi cùng gia đình tối đa bốn người, so sánh Family có ban công; với thuê tháng, đối chiếu tổng chi phí và lịch vệ sinh chứ không chỉ giá phòng.",
    "en": "This windowed double is for up to two guests. A family of up to four can compare the Family with Balcony. For monthly stays, compare the total cost and housekeeping arrangement as well as the room rate.",
    "alternative": "family-homestay"
  },
  "huyenhomestay/family-homestay": {
    "vi": "Hai giường đôi dành cho tối đa bốn khách, phù hợp để cân nhắc khi muốn ở chung. Với một hoặc hai người, có thể so sánh phòng Double có cửa sổ để chọn theo nhu cầu thay vì mặc định phòng Family luôn phù hợp hơn.",
    "en": "Two double beds accommodate up to four guests sharing. Solo travellers or couples can compare the Double with Window to match their needs rather than assuming a Family category is always preferable.",
    "alternative": "private-room"
  },
  "huyenhomestay/huyen-double": {
    "vi": "Nếu ưu tiên không gian sân, hỏi rõ lối vào, quyền sử dụng và mức độ riêng tư. Nếu cửa sổ là tiêu chí chính, so sánh Double có cửa sổ; tên phòng không xác nhận có bếp hoặc tiện ích giặt riêng.",
    "en": "For the outdoor space, confirm access, use rules and privacy. If a window is the main priority, compare the Double with Window. The category name does not establish a kitchen or private laundry.",
    "alternative": "private-room"
  }
};

export const roomDecisions = Object.fromEntries(
  Object.entries(roomDecisionsData).filter(
    ([key]) => !key.startsWith("ae-guesthouse/") && !key.startsWith("huyenhomestay/")
  )
) as Record<string, { vi: string; en: string; alternative: string }>;
