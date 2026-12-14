# v102: los dos comentaristas del juego (narrador + analista) grabados con ElevenLabs (modelo eleven_v4).
# El narrador ("n") canta la jugada; el analista ("c", ex jugador) opina y le contesta. Personajes inventados:
# el narrador se llama Toni y el analista Rafa.
# Uso (la clave la pone el proxy de la sesión; no se guarda ninguna clave en el repo):
#   python3 tools/comentaristas.py           -> genera lo que falte en assets/voz/{n,c} y reescribe lines.json
import json, os, subprocess, sys
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'voz')
KEY = os.environ.get('XI_API_KEY', 'proxy-injected')
VOICES = {'n': os.environ.get('VOZ_N', '30jLfQdV8RTduXvosh02'), 'c': os.environ.get('VOZ_C', 'orF2qy9215xjwqqxqsWW')}
E, S, C, L_ = '[excited] ', '[shouting] ', '[calm] ', '[laughs] '

N = {
 'kickoff': [E+'¡Rueda el balón! ¡Arranca el partido!', E+'¡Pita el árbitro y empezamos! ¡Qué ambientazo!', '¡Ya estamos en marcha! Noventa minutos por delante.', E+'¡Comienza el encuentro! ¡Vamos allá!'],
 'build': [C+'Toca atrás, empiezan de nuevo.', C+'Circulación paciente en defensa.', 'Mueven el balón sin prisa.', 'Salen jugando desde atrás.', C+'La tienen los centrales, tranquilidad.', 'Buscan la línea de pase entre la presión.'],
 'mid': ['Conducción por el centro del campo.', E+'¡Avanza con decisión!', 'Cambio de orientación... ¡buena visión!', 'Gana la línea divisoria y levanta la cabeza.', 'Toca, toca... y vuelve a tocar.', E+'¡Se va por la banda!', 'Combinación rápida por dentro.'],
 'attack': [E+'¡Se acercan al área!', E+'¡Atención, que llegan con peligro!', E+'¡Entran en la frontal!', 'Tres cuartos de campo, buscan el último pase.', E+'¡Encara al defensor!', E+'¡Uno contra uno!', 'La defensa recula... ¡cuidado!'],
 'danger': [S+'¡Dentro del área! ¡Peligro!', S+'¡Está solo! ¡Está solo!', S+'¡Llega, llega, llega!', S+'¡Mano a mano!', E+'¡Puede ser la ocasión!', E+'¡La defensa no llega!'],
 'counter': [S+'¡Contraataque! ¡Salen como un rayo!', E+'¡A la contra, tres contra dos!', E+'¡Robo y salida en velocidad!', E+'¡Pillan a la defensa descolocada!', S+'¡Transición rapidísima!'],
 'longball': [E+'¡Pelotazo en profundidad!', 'Envío largo... a ver quién la gana.', 'Lanza en largo para saltar líneas.'],
 'through': [E+'¡Pase al hueco!', E+'¡Qué pase entre líneas!', S+'¡La mete al espacio, se queda solo!', E+'¡Filtrado perfecto!'],
 'cross': [E+'¡Centro al área!', S+'¡Balón colgado al segundo palo!', E+'¡Centro tenso al punto de penalti!', E+'¡Pone el balón en la olla!', 'Busca la cabeza del delantero.'],
 'shot': [S+'¡Dispara!', S+'¡Remate!', S+'¡Chuta!', S+'¡Le pega con todo!', E+'¡Lo intenta desde lejos!', S+'¡Zapatazo!'],
 'header': [S+'¡Remate de cabeza!', S+'¡Cabezazo!', E+'¡Se eleva más que nadie!', E+'¡La peina!'],
 'save': [S+'¡Paradón del portero!', S+'¡Lo saca el guardameta! ¡Qué reflejos!', E+'¡Mano salvadora!', S+'¡Vuela el portero!', E+'¡El portero dice que no!', E+'¡Qué estirada!'],
 'catch': [C+'Blocaje seguro.', 'La atrapa sin problemas.', 'Sale y la agarra.'],
 'post': [S+'¡Al palo! ¡Uy, por muy poco!', S+'¡Se estrella en la madera!', S+'¡Larguero! ¡Se salvan!', E+'¡La madera, otra vez la madera!'],
 'wide': [E+'¡Se marcha fuera por poco!', 'Desviado. No encuentra portería.', E+'¡Uy! ¡Rozando el palo!', E+'¡Por centímetros!', E+'¡Ay, qué cerca!'],
 'over': [E+'¡Por encima del larguero!', 'Se le fue alto.', E+'¡A las nubes!'],
 'goal': [S+'¡Goooooool! ¡Golazo!', S+'¡Gooooooool! ¡Qué manera de definir!', S+'¡Adentro! ¡Gol, gol, gol!', S+'¡Goooool! ¡La revienta!', S+'¡Golazo! ¡A la escuadra!', S+'¡Goooooooool! ¡Locura en el estadio!', S+'¡La mete! ¡Gooooool!', S+'¡Goooool! ¡Imparable!'],
 'goal_tie': [S+'¡Empatan! ¡Todo igualado!', S+'¡El empate! ¡Partido nuevo!', E+'¡Igualan el marcador!'],
 'goal_lead': [S+'¡Se ponen por delante!', E+'¡Toman la ventaja!', S+'¡Golpe en el marcador! ¡Por delante!'],
 'goal_extend': [E+'¡Amplían la ventaja!', S+'¡Otro más! ¡Esto es una goleada!', E+'¡Sentencian el partido!'],
 'goal_late': [S+'¡En el último suspiro! ¡Increíble!', S+'¡Gol en el descuento! ¡Locura total!', S+'¡Al final! ¡En el último minuto!'],
 'tackle': [E+'¡Gran entrada!', E+'¡Qué recuperación!', E+'¡Le roba la cartera!', E+'¡Corte providencial!', E+'¡Llega al cruce!', 'Gana el duelo.'],
 'steal': ['Pierden el balón.', 'Robo en el centro del campo.', E+'¡Se la quitan!', 'Les cortan el pase.'],
 'skill': [E+'¡Qué regate!', S+'¡Lo deja sentado!', E+'¡Recorte magistral!', E+'¡Bicicleta y se va!', E+'¡Caño! ¡Qué atrevimiento!', S+'¡Qué jugadón!'],
 'goodpass': [E+'¡Qué pase!', E+'¡Pase medido!', E+'¡Asistencia de lujo!', E+'¡Visión de juego!'],
 'foul': ['Falta. El árbitro detiene el juego.', 'Le derriban. Falta.', 'Entrada a destiempo, falta.', 'Falta en zona peligrosa.', 'Agarrón. Falta.'],
 'yellow': ['Tarjeta amarilla.', 'Amonestado. Tendrá que tener cuidado.', E+'¡Amarilla! Merecida.', 'El árbitro saca la cartulina amarilla.'],
 'red': [S+'¡Tarjeta roja! ¡Expulsado!', S+'¡Roja directa! ¡A la calle!', E+'¡Expulsión! Se quedan con diez.'],
 'penalty': [S+'¡Penalti! ¡El árbitro señala los once metros!', S+'¡Pena máxima!', E+'¡Penalti! ¡Momento decisivo!'],
 'offside': ['Fuera de juego. Bien señalado.', 'Bandera arriba, fuera de juego.', 'Adelantado. Se anula la jugada.', 'Fuera de juego por muy poco.'],
 'corner': ['Saque de esquina.', E+'¡Córner! Suben los centrales.', 'Córner. Atención al primer palo.', 'Otro córner más.'],
 'freekick': ['Falta a favor. Balón parado.', E+'¡Falta peligrosa! ¿Quién la lanza?', E+'¡Falta en la frontal, cuidado!', 'Preparan la estrategia.'],
 'throwin': ['Saque de banda.', 'Fuera por la banda.', 'Saque de banda rápido.'],
 'goalkick': ['Saque de puerta.', 'Sale por la línea de fondo.', 'Saque de puerta, a empezar de nuevo.'],
 'filler': [E+'¡Qué ambientazo hay hoy!', 'La grada empuja con todo.', 'Partido muy disputado.', 'Mucha intensidad en cada balón.', E+'¡Qué partidazo estamos viendo!', 'La afición canta sin parar.'],
 'draw0': ['Empate a cero, todo por decidir.', 'El marcador sigue sin moverse.', 'Partido igualado, nadie se impone.'],
 'late': [E+'¡Últimos minutos!', 'Se acaba el tiempo...', E+'¡Recta final del partido!', E+'¡Nervios en el tramo final!'],
 'half': ['Final de la primera parte. Nos vamos al descanso.', 'Descanso. Pausa para tomar aire.', 'Termina la primera mitad.'],
 'second': [E+'¡Comienza la segunda parte!', E+'¡Volvemos! ¡Arranca el segundo tiempo!', '¡Segunda mitad en marcha!'],
 'end': [E+'¡Final del partido!', E+'¡Pita el final el árbitro!', E+'¡Se acabó! ¡Final!'],
 'sub': ['Cambio en el equipo.', 'Movimiento en el banquillo, hay cambio.', 'Entra un jugador de refresco.'],
 'k_league': [E+'¡Nueva jornada de liga! Tres puntos en juego.', 'Partido de liga, y la tabla está muy apretada.'],
 'k_cup': [E+'¡Noche de copa! Aquí no hay mañana.', 'Partido de copa: el que pierda, se va a casa.'],
 'k_final': [S+'¡Es la gran final! ¡Noventa minutos para la gloria!', E+'¡Llegó el día! ¡Partido final!'],
 'k_champ': [E+'¡Noche de Copa de Campeones! ¡Aquí están los mejores!', 'Copa de Campeones... aquí sólo juegan los grandes.'],
 'k_rain': ['Llueve con ganas. El balón corre mucho sobre el césped mojado.', 'Partido pasado por agua, cuidado con los resbalones.'],
 'k_champion': [S+'¡Campeones! ¡Levantan el trofeo!', S+'¡El título es suyo! ¡Campeones!'],
 'k_out': ['Se acabó el sueño. Eliminados.', 'Eliminados. Hoy no pudo ser.'],
 'k_pens': [E+'¡Penaltis! ¡Se decide desde los once metros!', E+'¡Tanda de penaltis! ¡Nervios de acero!'],
 # nuevas v102
 'brawl': [E+'¡Uy, uy, uy, que se encaran!', E+'¡Se calientan los ánimos!', '¡Tangana! Tiene que intervenir el árbitro.', E+'¡Hay piques! Cabeza contra cabeza.'],
 'var': ['Atención... el VAR está revisando la jugada.', 'Revisión del VAR. Hay que esperar.', 'El árbitro se lleva la mano al oído... ¡revisión!'],
 'var_yes': [E+'¡El VAR rectifica! ¡Cambia la decisión!', E+'¡Decisión revocada tras la revisión!', S+'¡El VAR le da la razón!'],
 'var_no': ['Se mantiene la decisión del árbitro.', 'Nada que revisar, sigue el juego.', 'El VAR confirma lo que había visto el árbitro.'],
 'appeal': ['Protestan los jugadores...', 'Piden algo al árbitro, pero no lo ve.', 'Se quejan, reclaman al colegiado.'],
 'double': [E+'¡Le cierran entre dos!', E+'¡Ayuda defensiva, le hacen la cobertura!', '¡Doble marca, no tiene salida!'],
 'ask': ['¿Cómo lo ves, Rafa?', '¿Qué te está pareciendo, Rafa?', 'Rafa, ¿qué opinas?', 'Dinos, Rafa.', '¿Tú qué harías ahí, Rafa?', 'Rafa, analízanos esto.'],
}
# goles con nombre del club (nombres inventados del juego)
TEAMS = ['el Madrid Blanco', 'el Barcelona Azulgrana', 'el Madrid Rojiblanco', 'el Bilbao Rojiblanco', 'el Villarreal Amarillo', 'el Sevilla Verdiblanco', 'el Donostia Blanquiazul', 'el Valencia Blanquinegro', 'el Sevilla Blanco', 'el Girona Rojiblanco', 'el Vigo Celeste', 'el Vallecas', 'el Pamplona Rojillo', 'el Getafe Azul', 'el Barcelona Blanquiazul', 'el Palma Bermellón', 'el Vitoria Albiazul', 'el Elche Franjiverde', 'el Valencia Azulgrana', 'el Oviedo Azul',
         'el Manchester Celeste', 'el North London Rojo', 'el Merseyside Rojo', 'el West London Azul', 'el Tyneside', 'el Manchester Rojo', 'el Midlands Burdeos', 'el North London Blanco', 'el Sussex', 'el East London Burdeos', 'el South London', 'el Trent Rojo', 'el Merseyside Azul', 'el Dorset', 'el West London Rojiblanco', 'el Thames Blanco', 'el Midlands Oro', 'el Yorkshire Blanco', 'el Lancashire', 'el Wearside', 'tu equipo']
N['team'] = [S + '¡Gol ' + ('del ' + t[3:] if t.startswith('el ') else 'de ' + t) + '!' for t in TEAMS]

# el analista: opiniones neutrales (no sabe de qué equipo eres)
A = {
 'c_goal': [L_+'¡Qué barbaridad! Es que no se puede definir mejor.', 'Eso es tener sangre fría, Toni. Mira al portero y la pone donde quiere.', E+'¡Golazo! Para verlo diez veces.', 'La jugada nace de un buen pase, y el delantero no perdona.', 'Ahí la defensa se ha quedado mirando. Error de marca.', E+'¡Qué manera de rematar! Con el empeine, seco, imposible.', 'Muy bien trabajado. Paciencia, y en el momento justo, a la red.', 'Esto cambia el partido por completo, Toni.'],
 'c_save': ['Gran parada. Bien colocado y con una reacción tremenda.', '[impressed] Es que ese balón iba dentro, eh.', 'El portero ha leído el disparo antes que nadie.', 'Mano firme. Así se gana un partido también.', 'Reflejos de gato. No se puede hacer mejor.'],
 'c_miss': ['[sighs] Esa no la puede fallar. Tenía que ir al palo largo.', 'Le ha faltado templanza. Con más calma es gol.', 'Ha querido darle demasiado fuerte.', 'Buena llegada, pero hay que definir mejor.', 'Uf... de esas que luego se recuerdan.', 'El delantero lo sabe, esa era la ocasión.'],
 'c_post': ['¡La madera! Cuestión de centímetros.', 'Hoy el palo juega con la defensa.', 'Mira que es difícil darle al palo, ¿eh?'],
 'c_foul': ['Ha llegado tarde. Es falta clara.', 'Ese tipo de entradas sobran, Toni.', 'Falta inteligente, corta el contragolpe.', 'Pues yo no la veo tan clara, ¿eh?', 'Ahí el árbitro tiene que pitar, sin duda.'],
 'c_card': ['La tarjeta es justa. Entra sin mirar el balón.', 'Amarilla merecida, y ahora a jugar con cuidado.', 'Es amarilla por cortar la jugada, no hay discusión.', 'Ojo que ya está amonestado, ahora cualquier cosa le cuesta caro.'],
 'c_red': ['Roja clarísima. Le deja a su equipo con diez.', 'No se puede entrar así. Ha puesto en peligro al rival.', 'Eso le va a costar caro a su equipo, Toni.'],
 'c_brawl': ['Hay que tener cabeza fría. Así no se gana nada.', '[laughs] Tranquilos, señores, que esto es fútbol.', 'El árbitro tiene que poner orden ya.'],
 'c_var': ['A ver qué ve el VAR, porque desde aquí hay dudas.', 'Yo creo que lo van a cambiar, Toni.', 'Es una jugada muy de milímetros.', 'Con la repetición se ve mucho mejor.'],
 'c_skill': ['[laughs] ¡Qué descaro! Así se juega en la calle.', 'Talento puro. Eso no se entrena, Toni.', 'Le ha dejado clavado al defensor.', 'Cuando tiene espacio, es imparable.'],
 'c_tackle': ['Gran lectura defensiva. Llega a tiempo.', 'Eso es defender: paciencia y en el momento justo.', 'Le ha medido perfecto, al balón.', 'Muy serio atrás, no dejan respirar.'],
 'c_view_lead': ['Se nota quién manda. Tienen el balón y las ocasiones.', 'El que va perdiendo tiene que arriesgar más.', 'Cuidado, que el que va por delante puede relajarse.', 'Están muy bien plantados, es difícil hacerles daño.'],
 'c_view_even': ['Partido muy igualado. Cualquier detalle lo decide.', 'Los dos equipos se respetan mucho.', 'Está muy abierto, puede pasar cualquier cosa.', 'Mucha táctica. Ninguno quiere cometer el primer error.'],
 'c_view_00': ['Falta el último pase. Llegan, pero sin precisión.', 'El primer gol va a ser clave, Toni.', 'Hay que arriesgar un poco más en tres cuartos.'],
 'c_tactic': ['La presión alta les está saliendo bien.', 'Tienen que abrir el campo, por dentro está muy cerrado.', 'Las bandas son la clave hoy.', 'El centro del campo es una batalla.'],
 'c_late': ['Ahora cada balón vale oro.', 'Las piernas ya pesan. Aquí se ve quién está mejor preparado.', 'Final de partido, nervios a flor de piel.'],
 'c_half': ['Primera parte intensa. Habrá ajustes en el vestuario.', 'Hay cosas que corregir en el descanso.', 'Me está gustando. Buen ritmo, buen fútbol.'],
 'c_end': ['Partidazo, Toni. Ha merecido la pena.', 'Al final, el fútbol premia al que más lo busca.', 'Un resultado que da que pensar a los dos equipos.', 'Gran espectáculo. La afición se va contenta.'],
 'c_pen': ['Es penalti, no hay duda. Le toca claramente.', 'Momento de nervios. El que lo tire tiene que estar frío.', 'Que elija un lado y no cambie de idea.'],
 'c_offside': ['Bien pitado, sale un poco antes de tiempo.', 'Tiene que aguantar la carrera medio segundo más.', 'Esa línea defensiva está muy bien coordinada.'],
 'c_counter': ['Eso es lo que más daño hace, la transición rápida.', 'En cuanto roban, salen como flechas.', 'Cuidado con esas contras, que matan.'],
 'c_sub': ['Cambio lógico, le faltaban piernas.', 'Busca refrescar el ataque.', 'Veremos si con este cambio cambia el partido.'],
 'c_appeal': ['Yo ahí veo contacto, Toni.', 'Protestan, pero el árbitro estaba bien colocado.', 'Es de esas jugadas que el VAR podría mirar.'],
 'c_double': ['Muy bien la ayuda. Así se defiende en equipo.', 'Dos contra uno, no tiene escapatoria.'],
}
CALM = {'build', 'foul', 'yellow', 'offside', 'corner', 'half', 'throwin', 'goalkick', 'catch', 'sub', 'filler', 'draw0', 'k_league', 'k_rain', 'k_out', 'var', 'var_no', 'appeal', 'ask'}

def gen(vk, key, i, text):
  f = f'{OUT}/{vk}/{key}{i}.mp3'
  if os.path.exists(f) and os.path.getsize(f) > 2000: return 0
  stab = 0.0 if (vk == 'n' and key not in CALM) else 0.5
  body = json.dumps({'text': text, 'model_id': 'eleven_v4', 'voice_settings': {'stability': stab, 'similarity_boost': 0.8}})
  r = subprocess.run(['curl', '-s', '-m', '90', '-o', f, '-w', '%{http_code}', '-X', 'POST', f'https://api.elevenlabs.io/v1/text-to-speech/{VOICES[vk]}?output_format=mp3_44100_64',
                      '-H', 'xi-api-key: ' + KEY, '-H', 'Content-Type: application/json', '-d', body], capture_output=True, text=True)
  if r.stdout != '200':
    print('ERROR', vk, key, i, r.stdout, open(f, 'rb').read()[:200] if os.path.exists(f) else ''); sys.stdout.flush()
    if os.path.exists(f): os.remove(f)
    return -1
  return len(text)

def chars():
  return sum(len(t) for d in (N, A) for v in d.values() for t in v)

if __name__ == '__main__':
  if sys.argv[1:] == ['count']: print(chars(), sum(len(v) for v in N.values()), sum(len(v) for v in A.values())); sys.exit()
  sets = {'n': N, 'c': A}
  man = {}   # sólo los dos comentaristas (las voces 'a' y 'b' de antes ya no están en el juego)
  for vk, d in sets.items():
    os.makedirs(f'{OUT}/{vk}', exist_ok=True)
    spent = 0
    for key, lines in d.items():
      for i, t in enumerate(lines):
        r = gen(vk, key, i, t)
        if r < 0: sys.exit(1)
        spent += r
    man[vk] = {k: len(v) for k, v in d.items()}
    print('voz', vk, 'lista, caracteres gastados', spent); sys.stdout.flush()
  json.dump(man, open(f'{OUT}/lines.json', 'w'))
