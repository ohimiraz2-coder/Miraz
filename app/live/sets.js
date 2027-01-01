// How each living picture moves.
// at: the part that stays in view when the picture is cropped. near, far, focus: distances,
// where 1 is the nearest plant. sway, flutter, lean: the wind. clouds: moving light on the
// field. sun: place (0 to 1), strength and size. glint: light on plastic. parts: the photo
// itself is cut into what is far, in between and near, so the near can move over the far.
// turn: how much further than in a photo the camera goes around. model: a scale model from
// tools/models, for the projects without a photo of their own.
const two = ['', '-front'];
const model = { model: true, parts: [''], at: [0.5, 0.5], near: 1, far: 1.53, focus: 1.2, turn: 2.6, sway: 0.014, flutter: 0, lean: 1, clouds: 0, dust: 0 };

export const sets = {
  prepare: { parts: ['', '-mid', '-front'], at: [0.5, 0.3], near: 1, far: 5, focus: 1.2, sway: 0.04, flutter: 0.002, lean: 1.2, clouds: 0, dust: 0.32, sun: [0.33, 0.012, 0.42, 0.15], glow: [1, 0.84, 0.55] },
  cross: { parts: two, at: [0.4, 1], near: 1, far: 5, focus: 1.25, sway: 0.034, flutter: 0.004, lean: 1.2, clouds: 0.18, dust: 0.1 },
  protect: { parts: two, at: [0.62, 0.72], near: 1, far: 6, focus: 1.9, sway: 0.044, flutter: 0.007, lean: 1.3, clouds: 0.32, dust: 0 },
  ripen: { parts: [''], at: [0.5, 0.72], near: 1, far: 6, focus: 2, sway: 0.052, flutter: 0.006, lean: 1.3, clouds: 0.4, dust: 0 },
  harvest: { parts: two, at: [0.3, 0.3], near: 1, far: 5, focus: 1.5, sway: 0.034, flutter: 0.006, lean: 1.1, clouds: 0.14, dust: 0 },
  measure: { parts: [''], at: [0.5, 0.62], near: 1, far: 5, focus: 1.9, sway: 0.02, flutter: 0.004, lean: 1, clouds: 0.34, dust: 0.36, sun: [-0.05, 0.2, 0.25, 0.4], glow: [1, 0.86, 0.6] },
  trial: { parts: two, at: [0.5, 0.56], near: 1, far: 6, focus: 1.8, sway: 0.038, flutter: 0.007, lean: 1.3, clouds: 0.3, dust: 0 },
  early: { parts: [''], at: [0.5, 0.6], near: 1, far: 6, focus: 1.8, sway: 0.052, flutter: 0.006, lean: 1.3, clouds: 0.38, dust: 0 },
  select: { parts: [''], at: [0.62, 0.5], near: 1, far: 3.2, focus: 1.6, sway: 0, flutter: 0.004, lean: 1, clouds: 0, dust: 0.12, glint: 0.35 },

  // each model has a wide picture for the cards and a tall one for the page of the project
  'rice-and-maize': model, 'rice-and-maize-tall': model,
  'solar-pump': model, 'solar-pump-tall': model,
  'city-forest': { ...model, sway: 0.008 }, 'city-forest-tall': { ...model, sway: 0.008 },
  bokashi: { ...model, sway: 0.01 }, 'bokashi-tall': { ...model, sway: 0.01 },
};

/** The picture for the page of a project. */
export const tall = name => (sets[name].model ? `${name}-tall` : name);

/** Every file of a picture, the photo of each part followed by its map. */
export const filesOf = (name, small) => sets[name].parts.flatMap(part => [`media/live/${name}${part}${small ? '-small' : ''}.avif`, `media/live/${name}${part}-map.webp`]);
