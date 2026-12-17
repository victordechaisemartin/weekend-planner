// The free services behind the map, run by the OpenStreetMap Foundation. They
// need no key, but they are meant for light use and ask that an app can change
// provider easily: this file is the only place to edit.
//   https://operations.osmfoundation.org/policies/tiles/
//   https://operations.osmfoundation.org/policies/nominatim/

export const TILES = {
  url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};

export const ADDRESS_SEARCH = {
  url: "https://nominatim.openstreetmap.org/search",
  /** At most one request per second */
  gapMs: 1100,
};
