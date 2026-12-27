// Shared by the home search, the rentals filter and the property page.
export const isoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const nextDay = (iso: string) => {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + 1);
  return isoDate(date);
};

export const bookingHorizon = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 2);
  return isoDate(date);
};

/** Reads ?arrival= and ?departure= and returns them only when they form a stay that can still be requested. */
export const stayFromQuery = (search: string) => {
  const params = new URLSearchParams(search);
  const arrival = params.get("arrival") || "";
  const departure = params.get("departure") || "";
  const valid = [arrival, departure].every((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))
    && arrival >= isoDate(new Date()) && departure > arrival && departure <= bookingHorizon();
  return valid ? { arrival, departure } : null;
};

/** Keeps a pair of date inputs inside the bookable period, with departure after arrival. */
export const linkDateInputs = (arrival: HTMLInputElement, departure: HTMLInputElement) => {
  const today = isoDate(new Date());
  arrival.min = today;
  arrival.max = departure.max = bookingHorizon();
  const update = () => {
    departure.min = nextDay(arrival.value || today);
    if (departure.value && departure.value < departure.min) departure.value = "";
  };
  arrival.addEventListener("change", update);
  update();
};
