// Metres from the centre of the field: x east, z south. Footprints come from OpenStreetMap.
export const FIELD = [[-44.7, -23.1], [65.3, -43.3], [79, 17.4], [-19.7, 34.1], [-32.3, 36]];

// [name, x, y, z, kind]; "guess" marks buildings whose look is not confirmed by a photo.
export const LABELS = [
  ['মাঠ', 16, 1.5, -4, 'school'],
  ['পুরাতন লাল ভবন', -5, 11.5, -38, 'school'],
  ['স্কুলের মসজিদ', 48, 6, -52, 'school'],
  ['প্রশাসনিক ভবন', 67, 13.5, -61, 'school'],
  ['এসেম্বলি হল', 25, 7.5, 33, 'school'],
  ['বিজ্ঞান ভবন', 96, 13, 39, 'school'],
  ['Main gate', -49, 6.2, -23.6, 'school'],
  ['ঝালমুড়ি', -40.6, 2.6, -4.6, 'school'],
  ['প্রধান শিক্ষকের বাসভবন', 70, 7.5, 44, 'guess'],
  ['শহীদ মিনার', 93, 5, 11.4, 'guess'],
  ['ছাত্রাবাস', 76, 9.5, 106, 'guess'],
  ['ফেনী সরকারি কলেজ', 84, 15.5, -14, 'other'],
  ['কলেজের মসজিদ', 74, 6, -45, 'other'],
  ['প্রাইমারি স্কুল', -13, 16, 44, 'other'],
  ['রাজাঝির দীঘি', -140, 3, 20, 'other'],
  ['কলেজ রোড', -52, 3, 0, 'other'],
  ['নবীনচন্দ্র সেন লাইব্রেরি', -66, 8, 16, 'other'],

];

// [name, x, z, bearing]: where the walker can be set down.
export const SPOTS = [
  ['মাঠ', -8, 2, 20], ['লাল ভবন', -30, -26.6, 102], ['Class', 33.1, 35.8, 260], ['প্রশাসনিক ভবন', 58, -42, 20], ['বিজ্ঞান ভবন', 82, 20, 120], ['College Road', -50, 8, 350], ['দীঘির পাড়', -92.6, 12, 350],
];
