// Labels on the 3D models. Each names an area and the real photos that show it; the first photo opens when the label is pressed.
export const areas = {
  '2bhk-standard': [
    { key: 'bed1', text: 'Bedroom 1', icon: 'bed-double', photos: ['standard-bedroom', 'standard-bedroom-wardrobe'] },
    { key: 'bed2', text: 'Bedroom 2', icon: 'bed-double', photos: ['standard-second-bedroom', 'standard-second-bedroom-window', 'standard-second-bedroom-tv'] },
    { key: 'kitchen', text: 'Kitchen', icon: 'cooking-pot', photos: ['standard-kitchen'] },
    { key: 'living', text: 'Living area', icon: 'sofa', photos: ['standard-living', 'standard-dining'] },
  ],
  '2bhk-deluxe': [
    { key: 'bed1', text: 'Bedroom 1', icon: 'bed-double', photos: ['deluxe-bedroom', 'deluxe-bedroom-window', 'deluxe-bedroom-chairs', 'deluxe-bedroom-ac'] },
    { key: 'bed2', text: 'Bedroom 2', icon: 'bed-double', photos: ['deluxe-second-bedroom'] },
    { key: 'kitchen', text: 'Kitchen', icon: 'cooking-pot', photos: ['deluxe-kitchen'] },
    { key: 'living', text: 'Living area', icon: 'sofa', photos: ['deluxe-living', 'deluxe-dining'] },
    { key: 'balcony', text: 'Balcony', icon: 'door-open', photos: ['deluxe-bedroom-balcony'] },
  ],
  'single-room-with-4-cots': [
    { key: 'cots', text: 'Four cots', icon: 'bed-single', photos: ['four-cots', 'four-cots-printed'] },
    { key: 'seating', text: 'Seating', icon: 'sofa', photos: ['four-cots-seating'] },
    { key: 'door', text: 'Entrance', icon: 'door-open', photos: ['four-cots-entrance'] },
  ],
  'single-room-with-3-cots': [
    { key: 'cots', text: 'Three cots', icon: 'bed-single', photos: ['three-cots', 'three-cots-striped'] },
    { key: 'seating', text: 'Seating', icon: 'sofa', photos: ['three-cots-sofa'] },
    { key: 'desk', text: 'Dressing table', icon: 'lamp-desk', photos: ['three-cots-desk'] },
  ],
  'single-room-with-2-cots': [
    { key: 'cots', text: 'Two cots', icon: 'bed-single', photos: ['two-cots', 'two-cots-entrance'] },
    { key: 'seating', text: 'Seating', icon: 'sofa', photos: ['two-cots-seating'] },
    { key: 'desk', text: 'TV and desk', icon: 'tv', photos: ['two-cots-tv'] },
  ],
};
