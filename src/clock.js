// Edgar Danyael Arellano Hernandez
// github.com/MFKazeBME
export const later = (task, delay) => setTimeout(task, delay);

export const every = (task, period) => setInterval(task, period);

export const still = (pulse) => clearInterval(pulse);
