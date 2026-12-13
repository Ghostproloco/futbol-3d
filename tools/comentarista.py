# Genera las grabaciones del comentarista con ElevenLabs (modelo eleven_v4).
# Uso (con la clave en la variable XI_API_KEY o a través del proxy de la sesión):
#   python3 tools/comentarista.py            -> genera lo que falte en assets/voz/{a,b}
# Las etiquetas [excited], [shouting]... dan emoción a la voz.
import json, os, subprocess, sys
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'voz')
KEY = os.environ.get('XI_API_KEY', 'dummy')
VOICES = {'a': 'D7dkYvH17OKLgp4SLulf', 'b': 'g4ucswVjPpazgbDDe327'}
E, S, C = '[excited] ', '[shouting] ', '[calm] '
L = {
 'kickoff': [E+'¡Rueda el balón! ¡Arranca el partido!', E+'¡Comienza el encuentro! ¡Que disfrute la afición!', E+'¡Pita el árbitro y empezamos! ¡Ambientazo en el estadio!', '¡Ya estamos en marcha! Noventa minutos por delante.', E+'¡Echa a rodar la pelota! ¡Vamos allá!', 'Saque inicial... ¡y comienza la batalla!'],
 'build': [C+'Toca atrás para empezar de nuevo.', C+'Circulación paciente en defensa.', 'Mueven el balón sin prisa, buscando el hueco.', C+'Juego horizontal, nadie quiere arriesgar.', 'La tienen los centrales, tranquilidad.', 'Abre a la banda para salir jugando.', C+'Paciencia, sacan el balón jugado desde atrás.', 'Se la devuelven al portero... no hay prisa.', 'Primer pase limpio, buena salida.', C+'Están cómodos con la pelota.', 'Busca la línea de pase entre la presión.', 'Ojo a la presión alta, salen como pueden.'],
 'mid': ['Conducción por el centro del campo.', E+'¡Avanza con decisión!', 'Toca, toca... y vuelve a tocar.', 'Cambio de orientación, ¡buena visión!', 'Gana la línea divisoria y levanta la cabeza.', E+'¡Se va por la banda, busca la carrera!', 'Paredes en el medio, juego muy vistoso.', 'Pierden metros, pero mantienen la posesión.', 'Ahora quieren acelerar el juego.', E+'¡Qué manera de mover la pelota!', 'Busca al delantero... muy marcado.', 'Combinación rápida por dentro.'],
 'attack': [E+'¡Se acercan al área!', E+'¡Atención, que llegan con peligro!', E+'¡Entran en la frontal!', 'Tres cuartos de campo, buscan el último pase.', E+'¡Ojo, ojo, que esto huele a gol!', E+'¡Mucha gente en ataque!', 'La defensa recula... ¡cuidado!', E+'¡Encara al defensor!', E+'¡Uno contra uno en la banda!', 'Buscan el desmarque al espacio.', E+'¡Va a por todas!', E+'¡Atacan con todo!'],
 'danger': [S+'¡Dentro del área! ¡Peligro!', S+'¡Está solo! ¡Está solo!', S+'¡Llega, llega, llega!', E+'¡Puede ser la ocasión!', S+'¡Cuidado que se la juega!', S+'¡Mano a mano!', E+'¡Va directo a portería!', S+'¡Esto es gol, esto es gol!', E+'¡La defensa no llega!', E+'¡Quiere el remate!'],
 'counter': [S+'¡Contraataque! ¡Salen como un rayo!', E+'¡A la contra, tres contra dos!', S+'¡Transición rapidísima!', E+'¡Robo y salida en velocidad!', E+'¡Contragolpe, cuidado!', S+'¡Corren todos hacia arriba!', E+'¡Pillan a la defensa descolocada!', E+'¡Salida al galope!'],
 'longball': ['Balón largo buscando la espalda.', E+'¡Pelotazo en profundidad!', 'Envío largo... a ver quién la gana.', E+'¡Qué pase de cuarenta metros!', 'Busca el desmarque con un balón largo.', 'Lanza en largo para saltar líneas.'],
 'through': [E+'¡Pase al hueco!', E+'¡Qué pase entre líneas!', S+'¡La mete al espacio, se queda solo!', E+'¡Filtrado perfecto!', E+'¡Rompe la línea con un pase genial!', E+'¡Habilita al delantero!'],
 'cross': [E+'¡Centro al área!', E+'¡Centra... cuidado!', S+'¡Balón colgado al segundo palo!', E+'¡Centro peligroso!', E+'¡Pone el balón en la olla!', E+'¡Centro tenso al punto de penalti!', 'Busca la cabeza del delantero.', E+'¡Centro desde la banda!'],
 'shot': [S+'¡Dispara!', S+'¡Remate!', S+'¡Chuta!', S+'¡Saca el disparo!', S+'¡Le pega con todo!', S+'¡Tira a puerta!', E+'¡Lo intenta desde lejos!', S+'¡Zapatazo!', E+'¡Prueba fortuna!', S+'¡Remata!'],
 'header': [S+'¡Remate de cabeza!', S+'¡Cabezazo!', E+'¡Se eleva más que nadie!', E+'¡La peina!', S+'¡Testarazo!'],
 'save': [S+'¡Paradón del portero!', S+'¡Lo saca el guardameta! ¡Qué reflejos!', S+'¡Atajada espectacular!', E+'¡Mano salvadora!', S+'¡Qué parada! ¡Imposible!', E+'¡El portero dice que no!', S+'¡Vuela el portero!', E+'¡La saca con una mano!', E+'¡Seguro el guardameta!', S+'¡Milagro bajo palos!', E+'¡Qué estirada!', E+'¡Sin problemas para el portero!'],
 'catch': [C+'Blocaje seguro.', 'La atrapa sin problemas.', C+'Tranquilo el portero, la tiene.', 'Sale y la agarra.', 'Bien colocado, atrapa el balón.'],
 'post': [S+'¡Al palo! ¡Uy, por muy poco!', S+'¡Se estrella en la madera!', S+'¡Larguero! ¡Se salvan!', S+'¡El poste lo evita!', E+'¡La madera, otra vez la madera!'],
 'wide': [E+'¡Se marcha fuera por poco!', 'Desviado. No encuentra portería.', E+'¡Uy! ¡Rozando el palo!', 'Fuera. Le faltó dirección.', E+'¡Por centímetros!', 'Se va desviado, saque de puerta.', E+'¡Ay, qué cerca!', 'No encuentra los tres palos.'],
 'over': [E+'¡Por encima del larguero!', 'Se le fue alto.', E+'¡A las nubes!', 'Demasiada fuerza, sale por arriba.', E+'¡Uy, se le escapa por arriba!'],
 'goal': [S+'¡Goooooool! ¡Golazo!', S+'¡Gooooooool! ¡Qué manera de definir!', S+'¡Adentro! ¡Gol, gol, gol!', S+'¡Goooool! ¡La revienta!', S+'¡Golazo! ¡A la escuadra!', S+'¡Goooooooool! ¡Locura en el estadio!', S+'¡Gol! ¡Gol! ¡Gol! ¡No se lo pueden creer!', S+'¡Goooool! ¡Qué definición!', S+'¡La mete! ¡Gooooool!', S+'¡Golazo de bandera!', S+'¡Goooool! ¡Imparable!', S+'¡Adentro, adentro! ¡Golazo!'],
 'goal_tie': [S+'¡Empatan! ¡Todo igualado!', S+'¡El empate! ¡Partido nuevo!', E+'¡Igualan el marcador!', S+'¡Golazo del empate!'],
 'goal_lead': [S+'¡Se ponen por delante!', E+'¡Toman la ventaja!', S+'¡Golpe en el marcador! ¡Por delante!', E+'¡Adelantan a su equipo!'],
 'goal_extend': [E+'¡Amplían la ventaja!', S+'¡Otro más! ¡Esto es una goleada!', E+'¡Sentencian el partido!', E+'¡Se escapan en el marcador!'],
 'goal_late': [S+'¡En el último suspiro! ¡Increíble!', S+'¡Gol en el descuento! ¡Locura total!', S+'¡Al final! ¡En el último minuto!'],
 'tackle': [E+'¡Gran entrada!', E+'¡Qué recuperación!', E+'¡Le roba la cartera!', E+'¡Corte providencial!', E+'¡Entrada limpia, perfecta!', E+'¡Qué manera de defender!', 'Recupera con autoridad.', E+'¡Barrida espectacular!', E+'¡Llega al cruce!', 'Gana el duelo.'],
 'steal': ['Pierden el balón.', 'Robo en el centro del campo.', 'Intercepción, cambia la posesión.', E+'¡Se la quitan!', 'Balón dividido... y la gana.', 'Anticipación perfecta.', 'Les cortan el pase.', 'Mal pase, la recupera el rival.'],
 'skill': [E+'¡Qué regate!', S+'¡Lo deja sentado!', E+'¡Recorte magistral!', E+'¡Bicicleta y se va!', E+'¡Magia pura!', S+'¡Qué jugadón!', E+'¡Se marcha de su marcador!', E+'¡Caño! ¡Qué atrevimiento!', E+'¡Elástica y adiós!', E+'¡Driblin espectacular!'],
 'goodpass': [E+'¡Qué pase!', E+'¡Pase medido!', 'Buen balón, lo deja de cara.', E+'¡Asistencia de lujo!', 'Pase preciso al pie.', E+'¡Visión de juego!', 'Toque sutil.', E+'¡Qué calidad en el pase!'],
 'foul': ['Falta. El árbitro detiene el juego.', 'Falta clara, pita el colegiado.', 'Le derriban. Falta.', 'Entrada a destiempo, falta.', 'El árbitro no lo duda, falta.', 'Se queja el jugador... es falta.', 'Falta en zona peligrosa.', 'Agarrón. Falta.'],
 'yellow': ['Tarjeta amarilla.', 'Amonestado. Tendrá que tener cuidado.', E+'¡Amarilla! Merecida.', 'El árbitro saca la cartulina amarilla.', 'Amarilla por la entrada.'],
 'red': [S+'¡Tarjeta roja! ¡Expulsado!', S+'¡Roja directa! ¡A la calle!', E+'¡Expulsión! Se quedan con diez.', S+'¡Segunda amarilla y fuera!'],
 'penalty': [S+'¡Penalti! ¡El árbitro señala los once metros!', S+'¡Pena máxima!', S+'¡Penalti clarísimo!', E+'¡Penalti! ¡Momento decisivo!'],
 'offside': ['Fuera de juego. Bien señalado por el asistente.', 'Bandera arriba, fuera de juego.', 'Adelantado. Se anula la jugada.', 'Fuera de juego por muy poco.', 'Se quedó en posición ilegal.'],
 'corner': ['Saque de esquina.', 'Córner. Se cargan las áreas.', E+'¡Córner! Suben los centrales.', 'Saque de esquina, ocasión a balón parado.', 'Córner. Atención al primer palo.', 'Otro córner más.'],
 'freekick': ['Falta a favor. Balón parado.', E+'¡Falta peligrosa! ¿Quién la lanza?', 'Colocan el balón para el libre directo.', E+'¡Falta en la frontal, cuidado!', 'Golpe franco.', 'Preparan la estrategia.'],
 'throwin': ['Saque de banda.', 'Fuera por la banda.', 'Saque de banda rápido.', 'Banda, a sacar.'],
 'goalkick': ['Saque de puerta.', 'Balón para el portero, saque de puerta.', 'Sale por la línea de fondo.', 'Saque de puerta, a empezar de nuevo.'],
 'filler': [E+'¡Qué ambientazo hay hoy!', 'La grada empuja con todo.', 'Partido muy disputado.', E+'¡Esto está precioso!', 'Mucha intensidad en cada balón.', 'No hay ni un segundo de respiro.', 'Se nota la tensión en el campo.', E+'¡Qué partidazo estamos viendo!', 'Los dos equipos quieren ganar.', 'El ritmo es altísimo.', 'La afición canta sin parar.', 'Duelo táctico muy interesante.', 'Ambos entrenadores dan indicaciones.', 'El público aprieta.', E+'¡Esto es fútbol del bueno!'],
 'draw0': ['Empate a cero, todo por decidir.', 'Sin goles de momento, pero con ocasiones.', 'El marcador sigue sin moverse.', 'Partido igualado, nadie se impone.'],
 'late': [E+'¡Últimos minutos!', 'Se acaba el tiempo...', E+'¡Recta final del partido!', 'Pocos minutos por delante, todo puede pasar.', E+'¡Nervios en el tramo final!'],
 'half': ['Final de la primera parte. Nos vamos al descanso.', 'Descanso. Pausa para tomar aire.', 'Termina la primera mitad.'],
 'second': [E+'¡Comienza la segunda parte!', E+'¡Volvemos! ¡Arranca el segundo tiempo!', '¡Segunda mitad en marcha!'],
 'end': [E+'¡Final del partido!', E+'¡Pita el final el árbitro!', E+'¡Se acabó! ¡Final!'],
 'sub': ['Cambio en el equipo.', 'Movimiento en el banquillo, hay cambio.', 'Entra un jugador de refresco.'],
}
# frases de competición (tanda H5): presentación del partido, lluvia, título, eliminación, penaltis
L.update({
 'k_league': [E+'¡Nueva jornada de liga! Tres puntos en juego.', 'Jornada de liga. Cada punto cuenta en la clasificación.', E+'¡Vamos con la liga! Hay que sumar.', 'Partido de liga, y la tabla está muy apretada.'],
 'k_cup': [E+'¡Noche de copa! Eliminatoria a partido único.', E+'¡Es la copa! Aquí no hay mañana.', 'Partido de copa: el que pierda, se va a casa.', E+'¡Eliminatoria de copa! Si hay empate, habrá penaltis.'],
 'k_final': [S+'¡Es la gran final! ¡Noventa minutos para la gloria!', S+'¡Final! ¡El trofeo espera al campeón!', E+'¡Llegó el día! ¡Partido final!'],
 'k_champ': [E+'¡Noche de Copa de Campeones! ¡Aquí están los mejores!', E+'¡Copa de Campeones! ¡Ambiente de las grandes noches!', 'Copa de Campeones... aquí sólo juegan los grandes.'],
 'k_rain': ['Llueve con ganas. El balón corre mucho sobre el césped mojado.', 'Partido pasado por agua, cuidado con los resbalones.', 'Lluvia intensa en el estadio. Terreno rápido.'],
 'k_champion': [S+'¡Campeones! ¡Levantan el trofeo!', S+'¡Son campeones! ¡Qué temporada histórica!', S+'¡El título es suyo! ¡Campeones!'],
 'k_out': ['Se acabó el sueño. Eliminados.', 'Eliminados. Hoy no pudo ser.', 'Adiós a la competición.'],
 'k_pens': [E+'¡Penaltis! ¡Se decide desde los once metros!', E+'¡Tanda de penaltis! ¡Nervios de acero!'],
})
TEAMS = ['el Madrid Blanco', 'el Barcelona Azulgrana', 'el Madrid Rojiblanco', 'el Bilbao Rojiblanco', 'el Villarreal Amarillo', 'el Sevilla Verdiblanco', 'el Donostia Blanquiazul', 'el Valencia Blanquinegro', 'el Sevilla Blanco', 'el Girona Rojiblanco', 'el Vigo Celeste', 'el Vallecas', 'el Pamplona Rojillo', 'el Getafe Azul', 'el Barcelona Blanquiazul', 'el Palma Bermellón', 'el Vitoria Albiazul', 'el Elche Franjiverde', 'el Valencia Azulgrana', 'el Oviedo Azul',
         'el Manchester Celeste', 'el North London Rojo', 'el Merseyside Rojo', 'el West London Azul', 'el Tyneside', 'el Manchester Rojo', 'el Midlands Burdeos', 'el North London Blanco', 'el Sussex', 'el East London Burdeos', 'el South London', 'el Trent Rojo', 'el Merseyside Azul', 'el Dorset', 'el West London Rojiblanco', 'el Thames Blanco', 'el Midlands Oro', 'el Yorkshire Blanco', 'el Lancashire', 'el Wearside', 'tu equipo']
L['team'] = [S + '¡Gol ' + ('del ' + t[3:] if t.startswith('el ') else 'de ' + t) + '!' for t in TEAMS]
B_KEYS = {k: (len(v) + 1) // 2 for k, v in L.items()}   # la voz Épico tiene la mitad de variantes
B_KEYS['team'] = len(TEAMS)
CALM = {'k_league', 'k_rain', 'k_out', 'build', 'foul', 'yellow', 'offside', 'corner', 'half', 'throwin', 'goalkick', 'catch', 'sub', 'filler', 'draw0'}

def gen(vk, key, i, text):
  f = f'{OUT}/{vk}/{key}{i}.mp3'
  if os.path.exists(f) and os.path.getsize(f) > 2000: return
  body = json.dumps({'text': text, 'model_id': 'eleven_v4', 'voice_settings': {'stability': 0.5 if key in CALM else 0.0, 'similarity_boost': 0.8}})
  r = subprocess.run(['curl', '-s', '-o', f, '-w', '%{http_code}', '-X', 'POST', f'https://api.elevenlabs.io/v1/text-to-speech/{VOICES[vk]}?output_format=mp3_44100_64',
                      '-H', 'xi-api-key: ' + KEY, '-H', 'Content-Type: application/json', '-d', body], capture_output=True, text=True)
  if r.stdout != '200': print('ERROR', vk, key, i, r.stdout, open(f, 'rb').read()[:200]); os.remove(f)

def gen_en():
  # voz inglesa: añade a_en y b_en sin tocar las grabaciones españolas
  sys.path.insert(0, os.path.dirname(__file__)); import comentarista_en as EN
  VOICES.update(EN.VOICES_EN)
  man = json.load(open(f'{OUT}/lines.json'))
  man['a_en'] = {k: len(v) for k, v in EN.L.items()}
  man['b_en'] = {k: ((len(v) + 1) // 2 if k != 'team' else len(v)) for k, v in EN.L.items()}
  for vk in EN.VOICES_EN:
    os.makedirs(f'{OUT}/{vk}', exist_ok=True)
    for key, lines in EN.L.items():
      for i, t in enumerate(lines[:man[vk][key]]): gen(vk, key, i, t)
    n = sum(1 for k in man[vk] for i in range(man[vk][k]) if not os.path.exists(f'{OUT}/{vk}/{k}{i}.mp3'))
    print('voz', vk, 'faltan', n); sys.stdout.flush()
    if n: del man[vk]   # incompleta: el juego sigue con la voz española
  json.dump(man, open(f'{OUT}/lines.json', 'w'))

if __name__ == '__main__' and sys.argv[1:] == ['en']: gen_en(); sys.exit()
if __name__ == '__main__':
  for vk in VOICES: os.makedirs(f'{OUT}/{vk}', exist_ok=True)
  man = {'a': {k: len(v) for k, v in L.items()}, 'b': B_KEYS}
  for vk in VOICES:
    for key, lines in L.items():
      for i, t in enumerate(lines[:man[vk][key]]): gen(vk, key, i, t)
    print('voz', vk, 'lista'); sys.stdout.flush()
  json.dump(man, open(f'{OUT}/lines.json', 'w'))
