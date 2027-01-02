export type Imagen = { src: string; x: number; y: number; w: number; pw: number; ph: number };

/** Posición y tamaño en % de la escena; `fx` es la entrada, `an` el movimiento continuo y `ojos` el parpadeo. */
export type Capa = Imagen & { o?: string; fx?: string; t?: number; an?: string; ojos?: Imagen[] };

export type Escena = { ancho: number; alto: number; capas: Capa[] };

/** Generado a partir de las ilustraciones de Berea: cada escena separada en capas para animarla por partes. */
export const ESCENAS = {
  noche: {
    ancho: 1600,
    alto: 560,
    capas: [
      {
        src: "noche-0.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 2000,
        ph: 700
      },
      {
        src: "noche-1.webp",
        x: 7.625,
        y: 18.214,
        w: 1.062,
        pw: 21,
        ph: 21,
        o: "47.1% 47.1%",
        an: "titila"
      },
      {
        src: "noche-2.webp",
        x: 10.125,
        y: 41.429,
        w: 1.062,
        pw: 21,
        ph: 21,
        o: "47.1% 47.1%",
        an: "titila2"
      },
      {
        src: "noche-3.webp",
        x: 6.438,
        y: 46.964,
        w: 0.938,
        pw: 19,
        ph: 19,
        o: "46.7% 46.7%",
        an: "titila3"
      },
      {
        src: "noche-4.webp",
        x: 25.5,
        y: 12.321,
        w: 20.5,
        pw: 410,
        ph: 595,
        o: "50.0% 86.3%",
        an: "niega",
        ojos: [
          {
            src: "noche-4-o0.webp",
            x: 35.671,
            y: 26.05,
            w: 28.659,
            pw: 118,
            ph: 40
          }
        ]
      },
      {
        src: "noche-5.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 2000,
        ph: 700
      },
      {
        src: "noche-6.webp",
        x: 42.688,
        y: 15.536,
        w: 31.188,
        pw: 624,
        ph: 495,
        o: "48.5% 96.7%",
        an: "tiembla"
      },
      {
        src: "noche-7.webp",
        x: 42.375,
        y: 63.393,
        w: 1.25,
        pw: 25,
        ph: 74,
        o: "110.0% 76.3%",
        an: "vapor"
      },
      {
        src: "noche-8.webp",
        x: 43.875,
        y: 63.393,
        w: 1.25,
        pw: 25,
        ph: 74,
        o: "50.0% 76.3%",
        an: "vapor2"
      },
      {
        src: "noche-9.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 2000,
        ph: 700
      }
    ]
  },
  playa: {
    ancho: 2000,
    alto: 940,
    capas: [
      {
        src: "playa-0.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 2400,
        ph: 1128
      },
      {
        src: "playa-1.webp",
        x: 81.45,
        y: 5.213,
        w: 9.1,
        pw: 218,
        ph: 218,
        o: "50.0% 50.0%",
        an: "sol"
      },
      {
        src: "playa-2.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 2400,
        ph: 1128
      },
      {
        src: "playa-3.webp",
        x: 2.7,
        y: 31.277,
        w: 95.15,
        pw: 2284,
        ph: 52,
        o: "21.3% -2125.6%",
        an: "ola"
      },
      {
        src: "playa-4.webp",
        x: 13.7,
        y: 37.66,
        w: 73.65,
        pw: 1768,
        ph: 64,
        o: "12.6% -1837.7%",
        an: "ola2"
      },
      {
        src: "playa-5.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 2400,
        ph: 1128
      },
      {
        src: "playa-6.webp",
        x: 28.4,
        y: 19.468,
        w: 44.2,
        pw: 1061,
        ph: 636,
        o: "50.0% -8.1%",
        an: "hamaca",
        ojos: [
          {
            src: "playa-6-o0.webp",
            x: 30.995,
            y: 39.623,
            w: 8.824,
            pw: 94,
            ph: 60
          }
        ]
      },
      {
        src: "playa-7.webp",
        x: 47.35,
        y: 81.596,
        w: 5.55,
        pw: 133,
        ph: 133,
        o: "47.7% 47.7%",
        an: "balon"
      },
      {
        src: "playa-8.webp",
        x: 61.8,
        y: 73.404,
        w: 10.4,
        pw: 250,
        ph: 300,
        o: "50.0% 76.0%",
        an: "nino",
        ojos: [
          {
            src: "playa-8-o0.webp",
            x: 34.615,
            y: 32.0,
            w: 30.769,
            pw: 77,
            ph: 30
          }
        ]
      },
      {
        src: "playa-9.webp",
        x: 27.8,
        y: 75.957,
        w: 10.4,
        pw: 250,
        ph: 271,
        o: "50.0% 73.5%",
        an: "nina",
        ojos: [
          {
            src: "playa-9-o0.webp",
            x: 34.615,
            y: 33.628,
            w: 30.769,
            pw: 77,
            ph: 30
          }
        ]
      },
      {
        src: "playa-10.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 2400,
        ph: 1128
      },
      {
        src: "playa-11.webp",
        x: 46.7,
        y: 82.34,
        w: 2.85,
        pw: 68,
        ph: 53,
        o: "10.5% 36.4%",
        an: "bandera"
      }
    ]
  },
  escuchar: {
    ancho: 1080,
    alto: 810,
    capas: [
      {
        src: "escuchar-0.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 972,
        ph: 729
      },
      {
        src: "escuchar-1.webp",
        x: 9.722,
        y: 29.506,
        w: 32.407,
        pw: 315,
        ph: 459,
        o: "52.9% 32.5%",
        fx: "left",
        t: 0.0,
        an: "flota",
        ojos: [
          {
            src: "escuchar-1-o0.webp",
            x: 35.714,
            y: 26.078,
            w: 28.571,
            pw: 90,
            ph: 31
          }
        ]
      },
      {
        src: "escuchar-2.webp",
        x: 57.87,
        y: 29.506,
        w: 32.407,
        pw: 315,
        ph: 459,
        o: "50.0% 32.5%",
        fx: "right",
        t: 0.15,
        an: "flota",
        ojos: [
          {
            src: "escuchar-2-o0.webp",
            x: 35.714,
            y: 26.078,
            w: 28.571,
            pw: 90,
            ph: 31
          }
        ]
      },
      {
        src: "escuchar-3.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 972,
        ph: 729
      },
      {
        src: "escuchar-4.webp",
        x: 10.463,
        y: 5.309,
        w: 41.019,
        pw: 399,
        ph: 169,
        o: "49.0% 38.3%",
        fx: "pop",
        t: 0.6,
        an: "flota"
      },
      {
        src: "escuchar-5.webp",
        x: 53.981,
        y: 70.494,
        w: 29.815,
        pw: 290,
        ph: 130,
        o: "48.8% 64.8%",
        fx: "up",
        t: 1.4
      },
      {
        src: "escuchar-6.webp",
        x: 67.315,
        y: 3.951,
        w: 14.259,
        pw: 139,
        ph: 139,
        o: "47.4% 34.4%",
        fx: "pop",
        t: 1.8,
        an: "flota"
      }
    ]
  },
  analizar: {
    ancho: 1080,
    alto: 810,
    capas: [
      {
        src: "analizar-0.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 972,
        ph: 729
      },
      {
        src: "analizar-1.webp",
        x: 6.759,
        y: 1.605,
        w: 30.37,
        pw: 295,
        ph: 416,
        o: "47.9% 31.8%",
        fx: "pop",
        t: 0.0,
        ojos: [
          {
            src: "analizar-1-o0.webp",
            x: 35.366,
            y: 33.766,
            w: 25.0,
            pw: 74,
            ph: 26
          }
        ]
      },
      {
        src: "analizar-2.webp",
        x: 63.241,
        y: 18.889,
        w: 30.37,
        pw: 295,
        ph: 310,
        o: "44.8% 45.6%",
        fx: "pop",
        t: 0.4
      },
      {
        src: "analizar-3.webp",
        x: 13.241,
        y: 49.753,
        w: 30.37,
        pw: 295,
        ph: 310,
        o: "47.9% 39.8%",
        fx: "pop",
        t: 0.8
      }
    ]
  },
  construir: {
    ancho: 1080,
    alto: 810,
    capas: [
      {
        src: "construir-0.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 972,
        ph: 729
      },
      {
        src: "construir-1.webp",
        x: 8.611,
        y: 6.543,
        w: 84.074,
        pw: 817,
        ph: 637,
        o: "49.2% 47.6%",
        fx: "up",
        t: 0.0
      },
      {
        src: "construir-2.webp",
        x: 10.926,
        y: 21.852,
        w: 38.333,
        pw: 373,
        ph: 221,
        o: "50.0% 50.0%",
        fx: "drop",
        t: 1.35
      },
      {
        src: "construir-3.webp",
        x: 50.741,
        y: 21.852,
        w: 38.333,
        pw: 373,
        ph: 221,
        o: "50.0% 50.0%",
        fx: "drop",
        t: 1.95
      },
      {
        src: "construir-4.webp",
        x: 10.926,
        y: 54.198,
        w: 38.333,
        pw: 373,
        ph: 221,
        o: "50.0% 50.0%",
        fx: "drop",
        t: 2.2
      },
      {
        src: "construir-5.webp",
        x: 50.741,
        y: 54.198,
        w: 38.333,
        pw: 373,
        ph: 271,
        o: "50.0% 40.9%",
        fx: "drop",
        t: 2.2,
        ojos: [
          {
            src: "construir-5-o0.webp",
            x: 17.15,
            y: 40.864,
            w: 12.56,
            pw: 47,
            ph: 20
          }
        ]
      },
      {
        src: "construir-6.webp",
        x: 80.556,
        y: 0.0,
        w: 14.815,
        pw: 144,
        ph: 135,
        o: "68.8% 33.3%",
        fx: "pop",
        t: 2.2,
        an: "gira"
      },
      {
        src: "construir-7.webp",
        x: 2.87,
        y: 77.901,
        w: 18.333,
        pw: 178,
        ph: 161,
        o: "44.9% 60.9%",
        fx: "pop",
        t: 2.2,
        an: "gira-i"
      }
    ]
  },
  equipo: {
    ancho: 1080,
    alto: 810,
    capas: [
      {
        src: "equipo-0.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 972,
        ph: 729
      },
      {
        src: "equipo-1.webp",
        x: 21.296,
        y: 0.247,
        w: 57.407,
        pw: 558,
        ph: 346,
        o: "50.0% 59.9%",
        fx: "up",
        t: 0.0
      },
      {
        src: "equipo-2.webp",
        x: 69.722,
        y: 48.765,
        w: 30.278,
        pw: 294,
        ph: 373,
        o: "45.0% 8.9%",
        fx: "right",
        t: 0.2,
        an: "flota",
        ojos: [
          {
            src: "equipo-2-o0.webp",
            x: 38.838,
            y: 32.289,
            w: 30.581,
            pw: 90,
            ph: 31
          }
        ]
      },
      {
        src: "equipo-3.webp",
        x: 0.0,
        y: 63.58,
        w: 26.111,
        pw: 254,
        ph: 265,
        o: "70.9% 49.8%",
        fx: "up",
        t: 0.35,
        an: "flota",
        ojos: [
          {
            src: "equipo-3-o0.webp",
            x: 35.106,
            y: 35.932,
            w: 29.078,
            pw: 74,
            ph: 26
          }
        ]
      },
      {
        src: "equipo-4.webp",
        x: 22.5,
        y: 63.333,
        w: 26.296,
        pw: 256,
        ph: 267,
        o: "79.9% 50.2%",
        fx: "up",
        t: 0.5,
        an: "flota",
        ojos: [
          {
            src: "equipo-4-o0.webp",
            x: 35.563,
            y: 36.364,
            w: 28.873,
            pw: 74,
            ph: 26
          }
        ]
      },
      {
        src: "equipo-5.webp",
        x: 45.185,
        y: 62.963,
        w: 26.296,
        pw: 256,
        ph: 270,
        o: "88.7% 50.7%",
        fx: "up",
        t: 0.65,
        an: "flota",
        ojos: [
          {
            src: "equipo-5-o0.webp",
            x: 35.563,
            y: 37.0,
            w: 28.873,
            pw: 74,
            ph: 26
          }
        ]
      },
      {
        src: "equipo-6.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 972,
        ph: 729
      }
    ]
  },
  soporte: {
    ancho: 1080,
    alto: 810,
    capas: [
      {
        src: "soporte-0.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 1080,
        ph: 810
      },
      {
        src: "soporte-1.webp",
        x: 8.519,
        y: 27.037,
        w: 38.519,
        pw: 416,
        ph: 591,
        o: "50.0% 32.3%",
        fx: "left",
        t: 0.0,
        an: "flota",
        ojos: [
          {
            src: "soporte-1-o0.webp",
            x: 36.058,
            y: 26.565,
            w: 27.885,
            pw: 116,
            ph: 38
          }
        ]
      },
      {
        src: "soporte-2.webp",
        x: 0.0,
        y: 0.0,
        w: 100.0,
        pw: 1080,
        ph: 810
      },
      {
        src: "soporte-3.webp",
        x: 57.407,
        y: 4.074,
        w: 33.056,
        pw: 357,
        ph: 651,
        o: "44.8% 48.7%",
        fx: "right",
        t: 0.3,
        an: "flota"
      },
      {
        src: "soporte-4.webp",
        x: 56.852,
        y: 20.247,
        w: 28.889,
        pw: 312,
        ph: 112,
        o: "46.8% 58.9%",
        fx: "pop",
        t: 1.0
      },
      {
        src: "soporte-5.webp",
        x: 61.944,
        y: 36.914,
        w: 28.889,
        pw: 312,
        ph: 112,
        o: "48.4% 54.5%",
        fx: "pop",
        t: 2.2
      },
      {
        src: "soporte-6.webp",
        x: 56.852,
        y: 53.58,
        w: 28.889,
        pw: 312,
        ph: 112,
        o: "46.8% 50.0%",
        fx: "pop",
        t: 2.2
      }
    ]
  }
} satisfies Record<string, Escena>;
