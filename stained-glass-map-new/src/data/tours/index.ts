import green from './dublin-green.json';
import fitzrovia from './fitzrovia.json';
import viaHotel from './fitzrovia-hotel.json';

export type Leg = { metres: number; line: number[][] };
export type Photo = {
  url: string; alt: string; edit?: string; interiorUrl?: string;
  credit?: { author: string; source: string; licence: string };
};
export type Stop = {
  name: string; address: string; text: string; access: string; visit: string;
  photo?: Photo; location?: string; artist?: [string, string];
};
export type Tour = {
  city: string; slug: string; title: string; intro: string; tip: string;
  duration: string; cover: Photo; stops: Stop[]; legs: Leg[];
  detour?: { stop: Stop; index: number; legs: Leg[] };
};

function commons(id: string, alt: string, author: string, file: string, licence = '2.0'): Photo {
  return { url: '/images/tours/' + id + '.webp', alt, credit: {
    author, licence, source: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file.replaceAll(' ', '_'))
  }};
}

const prince = { url: '/images/locations/the_happy_prince_peadar_lamb.jpg', alt: 'The Happy Prince by Peadar Lamb' };
const chapel = commons('chapel', 'Three tall windows in the chancel of Fitzrovia Chapel', 'AndyScott',
  'Fitzrovia Chapel, chancel stained glass.jpg', '4.0');

// Each slug is unique within its city. Leg geometry follows OSRM walking routes
// between entrances using OpenStreetMap data, with coordinates in [longitude, latitude].
export const tours: Tour[] = [
  {
    city: 'Dublin', slug: 'merrion-square-to-grafton-street', title: 'Merrion Square to Grafton Street',
    intro: 'I used to take friends on this walk through Dublin. We’d start in the National Gallery’s stained glass room, visit Oscar Wilde’s childhood home, cross St Stephen’s Green and finish with coffee under the windows at Bewley’s.',
    tip: 'Try a Saturday at 11am. Oscar Wilde House has limited opening days and charges admission. Check its calendar before you set off.',
    duration: '2½–3½ hours', cover: prince, legs: green,
    stops: [
      {
        name: 'National Gallery of Ireland', address: 'Merrion Square West',
        text: 'Start in Room 20, the stained glass room. Look for Harry Clarke’s The Song of the Mad Prince and see how he layered coloured glass. The panel pictured here is his Titania and Bottom, inspired by Shakespeare’s A Midsummer Night’s Dream.',
        photo: { url: '/images/locations/titiana_and_bottom.jpg', alt: 'Titania and Bottom by Harry Clarke at the National Gallery of Ireland' },
        access: 'Free admission · Room 20', visit: 'https://www.nationalgallery.ie/visit-us',
        location: 'national-gallery-of-ireland', artist: ['harry-clarke', 'Harry Clarke']
      },
      {
        name: 'Oscar Wilde House', address: '1 Merrion Square North', photo: prince,
        text: 'Walk up Merrion Square West to Oscar Wilde’s childhood home. At reception, look for a second prince. Peadar Lamb’s The Happy Prince brings Wilde’s story of a gilded statue and a swallow back to the house where he grew up.',
        access: 'Ticketed house visit', visit: 'https://oscarwildehouse.com/about/',
        location: 'american-college-dublin', artist: ['peadar-lamb', 'Peadar Lamb']
      },
      {
        name: 'Stauntons on the Green', address: '83 St Stephen’s Green South',
        text: 'Ask at reception to see The Blessed Julie and Two Children. Look closely at the patterns on the children’s clothes in Harry Clarke’s 1927 window.',
        photo: { url: '/images/locations/stauntons-on-the-green.jpeg', alt: 'Detail of the children in Harry Clarke’s window at Stauntons' },
        access: 'Hotel · ask permission', visit: 'https://www.stauntonsonthegreen.ie/art-collection/',
        location: 'stauntons-on-the-green', artist: ['harry-clarke', 'Harry Clarke']
      },
      {
        name: 'Whitefriar Street Church', address: '56 Aungier Street',
        text: 'After visiting the shrine of St Valentine, turn towards the organ. Above it, Hubert McGoldrick set the Virgin and Child at the centre of a group of windows.',
        photo: commons('whitefriar', 'Stained glass along the nave of Whitefriar Street Church', 'David Iliff',
          'Whitefriar Street Carmelite Church Stained Glass, Dublin, Ireland - Diliff.jpg', '3.0'),
        access: 'Church · avoid services', visit: 'https://whitefriarstreetchurch.com/opening-times/'
      },
      {
        name: 'Bewley’s Grafton Street', address: '78–79 Grafton Street',
        text: 'Spot Jim Fitzpatrick’s window facing Grafton Street, pictured here. Then head inside for coffee and ask for a table near Harry Clarke’s windows. Which details would you have missed from the street?',
        photo: commons('bewley', 'Jim Fitzpatrick’s front window in Bewley’s café', 'Rodhullandemu',
          "Stained glass, Bewley's Cafe, Dublin.jpg", '4.0'),
        access: 'Café · open daily', visit: 'https://bewleysgraftonstreet.com/opening-hours/', artist: ['harry-clarke', 'Harry Clarke']
      }
    ]
  },
  {
    city: 'London', slug: 'fitzrovia', title: 'A walk through Fitzrovia',
    intro: 'A sheaf of wheat above a pub door, a hospital chapel hidden in a courtyard and a cricketer immortalised in glass. Start on Rathbone Place and finish with a pint on Wells Street.',
    tip: 'Aim for 1pm on a Monday, Tuesday or Wednesday. Check the chapel’s open days first and get to The Champion while it’s still light.',
    duration: '80–95 min', cover: chapel, legs: fitzrovia,
    stops: [
      {
        name: 'The Wheatsheaf', address: '25 Rathbone Place',
        text: 'Look above the entrance for a sheaf of wheat in stained glass. Dylan Thomas and George Orwell both drank here. You can see the window from the pavement. Inside, look for the castle in the armorial glass pictured here.',
        photo: commons('wheat-glass', 'A castle and sheaves of wheat in a stained-glass roundel inside The Wheatsheaf', 'themostinept', 'The Wheatsheaf, Fitzrovia - 18th September 2025.jpg', '4.0'),
        access: 'Street view', visit: 'https://www.londonpubsgroup.camra.org.uk/viewnode.php?id=169411'
      },
      {
        name: 'Fitzrovia Chapel', address: 'Pearson Square', photo: chapel,
        text: 'Find the red-brick chapel of the old Middlesex Hospital inside the courtyard. Facing the sanctuary, compare the older Clayton & Bell windows on the left with the later glass opposite.',
        access: 'Free · check open days', visit: 'https://www.fitzroviachapel.org/visit-us/'
      },
      {
        name: 'All Saints', address: 'Margaret Street',
        text: 'Walk through the courtyard and into the nave, then turn back towards the west end. Follow the branches of Alexander Gibbs’s Tree of Jesse from the bottom of the window to the top.',
        photo: commons('saints', 'The Tree of Jesse in the great west window', 'John Salmon',
          'All Saints, Margaret Street, London W1 - West window - geograph.org.uk - 1668279.jpg'),
        access: 'Daily from 11am · avoid services', visit: 'https://asms.uk/worship/calendar/'
      },
      {
        name: 'The Champion', address: '12–13 Wells Street',
        text: 'Take a seat inside and find W. G. Grace among the portraits. Ann Sotheran’s stained glass looks at home in this Victorian pub, but the cricketer’s window dates from the 1990s.',
        photo: {
          ...commons('champion-glass', 'Three of Ann Sotheran’s stained-glass portraits seen from outside The Champion', 'Ewan-M', 'Champion, Fitzrovia, W1.jpg', '4.0'),
          edit: 'cropped and brightened',
          interiorUrl: 'https://alondoninheritance.com/londonpubs/the-champion-pub-and-oxford-market/'
        },
        access: 'Pub · from noon', visit: 'https://camra.org.uk/pubs/champion-london-129228'
      }
    ],
    detour: {
      index: 2, legs: viaHotel, stop: {
        name: 'Sanderson London', address: '50 Berners Street',
        photo: commons('piper', 'John Piper’s multicoloured stained-glass screen behind the stairs at Sanderson London', 'Ojwelch', 'Sanderson Hotel Stained Glass Screen - John Piper.jpg', '4.0'),
        text: 'Ask reception about John Piper’s glass behind the Billiard Room stairs. Curtains and private events can prevent a view. The hotel’s room guide has a photograph if you can’t get inside.',
        access: 'Hotel · access unconfirmed', visit: 'https://morgansoriginals.com/sanderson/meetings-and-workshops/'
      }
    }
  }
];

export const cityPath = (city: string) => '/tours/' + city.toLowerCase().replaceAll(' ', '-');
export const tourPath = (tour: Tour) => cityPath(tour.city) + '/' + tour.slug;
export const cities = [...new Set(tours.map(t => t.city))];
export const distance = (legs: Leg[]) => (legs.reduce((sum, l) => sum + l.metres, 0) / 1000).toFixed(2) + ' km';
