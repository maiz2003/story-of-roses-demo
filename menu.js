// The four bouquets in the shop's photos. Price: 135 SAR each.
// Names and notes describe what is in the photo; the shop can rename them.
var MENU = [
  { id: 'bouquets', name: 'الباقات', items: [
    { id: 'red-roses', img: 'red-roses', name: 'باقة الجوري الأحمر',
      note: 'جوري أحمر وجبسوفيلا، تغليف أسود وشريطة عيد ميلاد', o: [['مثل الصورة', 135]] },
    { id: 'lilac-lily', img: 'lilac-lily', name: 'باقة الليلك',
      note: 'ليليوم أبيض وجوري وردي وأقحوان، تغليف ليلكي', o: [['مثل الصورة', 135]] },
    { id: 'white-cream', img: 'white-cream', name: 'الباقة البيضاء',
      note: 'جوري أبيض وأقحوان وجبسوفيلا، تغليف بيج', o: [['مثل الصورة', 135]] },
    { id: 'pink-lily', img: 'pink-lily', name: 'الباقة الوردية',
      note: 'جوري وردي وليليوم وأقحوان، تغليف وردي', o: [['مثل الصورة', 135]] }
  ]}
];
if (typeof module !== 'undefined') module.exports = MENU;
