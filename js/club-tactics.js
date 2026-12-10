// v56: formación y forma de jugar de cada club real (índice de CLUBS), temporada 2026-27 (dic. 2026).
// Fuentes: páginas de temporada de Wikipedia y crónicas; formación, presión, anchura, ritmo y altura de línea son
// estimaciones del estilo de su entrenador. Sin nombres: valen también para la versión de tienda.
// [formación, estilo, presión 0-2, anchura, ritmo (menos = más rápido), altura de la línea, rasgo]
export const CLUB_TACTICS = [
  ["4-2-3-1", "counter", 1, 1.05, 0.85, -2, "bloque compacto, doble pivote, transiciones verticales rápidas"],  // 0
  ["4-2-3-1", "press", 2, 1.05, 0.8, 7, "línea altísima, fuera de juego, presión tras pérdida"],  // 1
  ["4-4-2", "counter", 1, 0.95, 0.95, -4, "bloque compacto, intensidad, contragolpe y balón parado"],  // 2
  ["4-2-3-1", "press", 2, 1.1, 0.85, 3, "presión intensa, extremos verticales, transiciones rápidas"],  // 3
  ["4-4-2", "press", 2, 1.05, 0.9, 3, "presión alta coordinada, juego directo, mucha intensidad"],  // 4
  ["4-2-3-1", "possession", 1, 1.05, 1.0, 1, "posesión paciente, talento entre líneas, mediapuntas creativos"],  // 5
  ["4-4-2", "press", 2, 1.0, 0.9, 2, "presión agresiva, transiciones rápidas, juego vertical"],  // 6
  ["4-4-2", "counter", 0, 0.95, 0.95, -5, "orden defensivo, bloque bajo, contra y balón parado"],  // 7
  ["4-2-3-1", "balanced", 1, 1.05, 0.95, 0, "equilibrio, orden táctico, bandas profundas"],  // 8
  ["4-2-3-1", "possession", 1, 1.05, 1.0, 2, "juego asociativo, salida combinada, extremos abiertos"],  // 9
  ["3-4-3", "possession", 2, 1.1, 0.95, 4, "salida desde atrás, cantera, carrileros altos"],  // 10
  ["4-2-3-1", "balanced", 1, 1.0, 0.95, 0, "orden, presión media, transiciones rápidas"],  // 11
  ["4-4-2", "direct", 1, 1.1, 0.9, 0, "intensidad, centros laterales, juego directo"],  // 12
  ["4-4-2", "direct", 1, 0.9, 0.85, -3, "agresividad, segundas jugadas, juego directo"],  // 13
  ["4-3-3", "possession", 2, 1.05, 1.0, 4, "salida desde atrás, posesión valiente, presión alta"],  // 14
  ["4-2-3-1", "possession", 1, 1.05, 1.0, 2, "control con balón, juego asociativo, presión tras pérdida"],  // 15
  ["4-4-2", "counter", 0, 0.95, 0.95, -4, "bloque bajo ordenado, contragolpe, pragmatismo"],  // 16
  ["4-4-2", "balanced", 1, 1.0, 1.0, 0, "interino, orden defensivo básico"],  // 17
  ["4-3-3", "possession", 1, 1.05, 1.0, 1, "posesión ordenada, juego por bandas"],  // 18
  ["4-2-3-1", "balanced", 1, 1.05, 0.95, 0, "canteranos, intensidad, transiciones rápidas"],  // 19
  ["4-2-3-1", "possession", 2, 1.0, 1.05, 5, "posesión paciente, laterales por dentro, 3-2-5"],  // 20
  ["4-3-3", "possession", 2, 1.05, 0.95, 5, "control posicional, presión alta, balón parado"],  // 21
  ["4-2-3-1", "press", 2, 1.05, 0.8, 5, "presión asfixiante, ataques verticales, contrapresión"],  // 22
  ["3-4-3", "possession", 2, 1.1, 0.95, 4, "posesión, carrileros profundos, línea de tres"],  // 23
  ["4-2-3-1", "press", 2, 1.0, 0.85, 3, "presión estilo Red Bull, sistemas flexibles"],  // 24
  ["4-2-3-1", "press", 2, 1.05, 0.9, 3, "presión intensa, laterales profundos, verticalidad"],  // 25
  ["4-2-3-1", "balanced", 1, 1.0, 0.95, 6, "línea adelantada, fuera de juego, salida provocada"],  // 26
  ["4-2-3-1", "possession", 2, 1.05, 1.05, 5, "salida provocando presión, posesión valiente"],  // 27
  ["4-2-3-1", "possession", 2, 1.05, 1.0, 5, "posesión dominante, presión alta, juego posicional"],  // 28
  ["4-2-3-1", "balanced", 1, 1.05, 0.95, 1, "llegada de mediocampistas, transiciones rápidas"],  // 29
  ["4-3-3", "direct", 1, 1.0, 0.9, 0, "pragmatismo, balón parado, juego directo"],  // 30
  ["3-4-3", "counter", 1, 1.1, 0.85, 0, "tres centrales, carrileros, transiciones verticales"],  // 31
  ["4-2-3-1", "counter", 0, 0.95, 0.95, -4, "bloque compacto, centros, balón parado"],  // 32
  ["4-2-3-1", "press", 2, 1.0, 0.8, 4, "gegenpressing, transiciones rápidas, intensidad"],  // 33
  ["4-2-3-1", "direct", 1, 1.05, 0.85, 0, "balón parado, juego directo, saques largos"],  // 34
  ["4-3-3", "balanced", 1, 1.05, 0.95, 0, "orden, extremos abiertos, transiciones rápidas"],  // 35
  ["4-2-3-1", "balanced", 1, 1.0, 0.95, 1, "flexibilidad táctica, presión media, orden"],  // 36
  ["4-3-3", "possession", 1, 1.05, 1.0, 1, "posesión, extremos abiertos, presión media"],  // 37
  ["4-2-3-1", "balanced", 1, 1.0, 0.95, 0, "orden defensivo, transiciones, pragmatismo"],  // 38
  ["4-2-3-1", "balanced", 1, 1.0, 0.95, 1, "bloque compacto, jóvenes, salida ordenada"],  // 39
  ["3-5-2", "balanced", 2, 1.05, 0.95, 3, "tres centrales, carrileros, presión alta"],  // 40
  ["4-3-3", "balanced", 1, 1.05, 1.0, -2, "pragmatismo, solidez defensiva, extremos"],  // 41
  ["3-4-3", "balanced", 1, 1.05, 0.95, 2, "tres centrales, carrileros, dos mediapuntas"],  // 42
  ["4-2-3-1", "possession", 2, 1.0, 1.0, 4, "juego posicional, presión alta, laterales por dentro"],  // 43
  ["4-3-3", "possession", 1, 1.0, 0.85, 5, "toque rápido, línea alta, posesión vertical"],  // 44
  ["3-4-3", "press", 2, 1.1, 0.85, 6, "marcajes al hombre, presión total, carrileros"],  // 45
  ["4-2-3-1", "possession", 2, 1.05, 1.0, 5, "posesión valiente, salida desde atrás, técnica"],  // 46
  ["4-3-3", "press", 2, 1.05, 0.85, 3, "presión eléctrica, ritmo alto, intensidad"],  // 47
  ["3-4-3", "press", 2, 1.05, 0.9, 3, "tres centrales, carrileros altos, presión al hombre"],  // 48
  ["3-5-2", "balanced", 1, 1.0, 0.95, -2, "tres centrales, carrileros profundos, transiciones rápidas"],  // 49
  ["3-5-2", "possession", 1, 1.0, 0.95, 0, "defensa de tres, salida limpia desde atrás"],  // 50
  ["3-5-2", "balanced", 1, 0.95, 0.95, -2, "bloque compacto, tres centrales, juego directo"],  // 51
  ["3-5-2", "balanced", 1, 1.0, 0.95, 1, "tres centrales, presión media, mucha intensidad"],  // 52
  ["3-5-2", "counter", 1, 0.95, 0.95, -3, "bloque compacto, contragolpe con dos puntas"],  // 53
  ["3-5-2", "balanced", 1, 1.0, 0.95, -2, "orden defensivo, intensidad y juego por bandas"],  // 54
  ["4-3-3", "counter", 1, 1.05, 0.9, -2, "bloque medio, transiciones rápidas por bandas"],  // 55
  ["4-3-3", "press", 1, 1.1, 0.9, 2, "4-3-3 ofensivo, extremos abiertos, verticalidad"],  // 56
  ["3-4-3", "press", 2, 1.05, 0.85, 4, "marcaje al hombre, presión alta intensa"],  // 57
  ["3-5-2", "counter", 0, 0.95, 0.95, -5, "bloque bajo, garra y transiciones"],  // 58
  ["4-3-3", "press", 2, 1.05, 0.9, 3, "presión alta, fútbol ofensivo y vertical"],  // 59
  ["4-2-3-1", "possession", 2, 1.15, 0.85, 7, "presión altísima, línea defensiva muy adelantada"],  // 60
  ["3-4-3", "balanced", 1, 1.0, 0.95, 0, "tres centrales, solidez y transiciones rápidas"],  // 61
  ["3-4-3", "possession", 1, 1.1, 0.95, 2, "tres centrales flexibles, posesión paciente"],  // 62
  ["4-3-3", "press", 2, 1.05, 0.85, 5, "presión agresiva, juego vertical rápido"],  // 63
  ["4-2-3-1", "possession", 2, 1.05, 0.9, 4, "posesión dominante, presión alta coordinada"],  // 64
  ["3-4-3", "counter", 1, 1.1, 0.85, 1, "tres centrales, carrileros, transiciones verticales"],  // 65
  ["4-2-3-1", "balanced", 1, 1.0, 1.0, 1, "orden táctico, presión media, juego combinativo"],  // 66
  ["4-4-2", "press", 2, 0.95, 0.85, 3, "presión intensa, ataque rápido por dentro"],  // 67
  ["4-4-2", "press", 2, 0.95, 0.85, 2, "pressing intenso, bloque compacto, verticalidad"],  // 68
  ["3-5-2", "counter", 1, 1.0, 0.95, -3, "bloque compacto, tres centrales, balón parado"],  // 69
  ["4-2-3-1", "balanced", 1, 1.05, 0.95, 1, "presión media, ataque directo por bandas"],  // 70
  ["4-2-3-1", "direct", 1, 1.0, 0.9, -1, "juego directo, balones largos al nueve"],  // 71
  ["3-5-2", "counter", 0, 0.95, 0.95, -4, "bloque compacto, solidez defensiva, contragolpe"],  // 72
  ["4-2-3-1", "balanced", 1, 1.0, 0.95, 0, "equipo intenso, transiciones rápidas"],  // 73
  ["3-4-3", "balanced", 1, 1.05, 0.95, 0, "tres centrales, carrileros, juego valiente"],  // 74
  ["3-4-3", "counter", 1, 1.0, 0.95, -3, "defensa sólida de tres, transiciones rápidas"],  // 75
  ["3-4-3", "press", 1, 1.05, 0.9, 1, "tres centrales, presión y juego vertical"],  // 76
  ["4-2-3-1", "possession", 1, 1.05, 0.95, 2, "posesión ofensiva, juego combinativo"],  // 77
  ["4-3-3", "possession", 2, 1.15, 0.85, 7, "presión alta, posesión, laterales muy ofensivos"],  // 78
  ["4-2-3-1", "balanced", 1, 1.05, 0.95, 0, "pragmatismo, bloque medio, transiciones rápidas"],  // 79
  ["4-3-3", "possession", 2, 1.05, 0.9, 5, "posesión dominante, presión tras pérdida"],  // 80
  ["4-2-3-1", "possession", 1, 1.05, 0.95, 2, "falso nueve, recuperar rápido tras pérdida"],  // 81
  ["3-4-3", "counter", 1, 1.0, 0.95, -2, "tres centrales, bloque sólido, contragolpe"],  // 82
  ["4-3-3", "possession", 2, 1.05, 0.9, 4, "posesión, presión alta, juego asociativo"],  // 83
  ["3-4-3", "balanced", 1, 1.05, 0.95, 0, "carrileros largos, intensidad, bloque medio"],  // 84
  ["4-3-3", "balanced", 1, 1.0, 1.0, 0, "interino, orden y continuidad"],  // 85
  ["4-2-3-1", "press", 2, 1.05, 0.9, 5, "presión alta estilo Klopp, control del balón"],  // 86
  ["4-3-3", "balanced", 1, 1.0, 0.95, 0, "intensidad, bloque compacto, juego directo"],  // 87
  ["3-4-3", "possession", 1, 1.05, 0.95, 2, "posesión valiente, jóvenes, influencia escandinava"],  // 88
  ["3-4-3", "balanced", 1, 1.0, 0.95, -1, "tres centrales, carrileros, bloque ordenado"],  // 89
  ["4-2-3-1", "possession", 1, 1.0, 0.95, 3, "salida de balón, laterales por dentro"],  // 90
  ["5-3-2", "counter", 0, 0.95, 1.0, -5, "bloque bajo, solidez y contragolpe"],  // 91
  ["4-3-3", "direct", 1, 1.05, 0.9, 0, "verticalidad, juego directo, libertad arriba"],  // 92
  ["3-4-3", "direct", 2, 1.0, 0.85, 3, "presión agresiva, juego directo y vertical"],  // 93
  ["3-5-2", "press", 1, 1.0, 0.9, 1, "intensidad, defensa de tres, identidad colectiva"],  // 94
  ["4-3-3", "counter", 0, 1.0, 0.95, -4, "bloque bajo, contragolpes rápidos"],  // 95
];
