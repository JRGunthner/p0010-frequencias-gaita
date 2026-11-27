export const instrumento = {
    fonte: "accordion-mp3",
    fole: "'",
    teclas: {
        "\\": {abrindo: "F3",  fechando: "D3"},
           z: {abrindo: "A3", fechando: "F3"},
           x: {abrindo: "C4",  fechando: "Bb3"},
           c: {abrindo: "Eb4",  fechando: "D4"},
           v: {abrindo: "G4",  fechando: "F4"},
           b: {abrindo: "A4", fechando: "Bb4"},
           n: {abrindo: "C5",  fechando: "D5"},
           m: {abrindo: "Eb5",  fechando: "F5"},
         ",": {abrindo: "G5",  fechando: "Bb5"},
         ".": {abrindo: "A5", fechando: "D6"},
         ";": {abrindo: "C6",  fechando: "F6"},

           a: {abrindo: "Bb3", fechando: "G3"},
           s: {abrindo: "D4", fechando: "Bb3"},
           d: {abrindo: "F4", fechando: "Eb4"},
           f: {abrindo: "Ab4", fechando: "G4"},
           g: {abrindo: "Bb4", fechando: "Bb4"},
           h: {abrindo: "D5", fechando: "Eb5"},
           j: {abrindo: "F5", fechando: "G5"},
           k: {abrindo: "Ab5", fechando: "Bb5"},
           l: {abrindo: "Bb5", fechando: "Eb6"},
         "ç": {abrindo: "D6", fechando: "G6"},
    },
};

/*
// Notas ponto_a#_d#_21_8:
// A#/D# : Gm/Cm
// Bb/Eb : Gm/Cm

fechando
--------
abrindo     A C G#

A#2 a#2 D#2 d#2
 G2 g2  G#2 g#2
-----------------
 F2 f2  A#2 a#2
C3m c3  G#2 g#2

   G3   A#3  D#4  G4   A#4  D#5  G5   A#5  D#6  G6
D3   F3   A#3  D4   F4   A#4  D5   F5   A#5  D6  F6
------------------------------------------------------
   A#3  D4   F4   G#4  A#4  D5   F5   G#5  A#5  D6
F3   A3   C4   D#4  G4   A4   C5   D#5  G5   A5   C6
*/