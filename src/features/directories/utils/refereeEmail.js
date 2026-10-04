/** Email de contacto (demo) de un árbitro a partir de su nombre. */
export const refereeEmailFor = (name) => `${(name || "ref").toLowerCase().replace(/[^a-z]+/g, ".")}@referee.fas`;
