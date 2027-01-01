// =====================================================
// APIX GYM · APIX, LA MASCOTA (personaje propio: una bolita morada)
// - estadoMascota() decide su humor y su mensaje a partir de tus datos reales.
// - apixSVG() lo dibuja según el humor.
// Los mensajes se eligen según la fecha (no al azar), así se pueden probar.
// =====================================================

// {nombre} = tu nombre; {dia} = el día de tu rutina que toca; {ejercicio} = su primer ejercicio
const MENSAJES_APIX = {
  anima: [
    "Hoy toca entrenar. Tu yo del futuro te lo agradecerá.",
    "No hacen falta ganas, hace falta empezar.",
    "Un entreno más, un paso más cerca.",
    "Las pesas no se levantan solas.",
    "El sofá te echará de menos. 😏",
    "¿Vamos, {nombre}? Hoy es un buen día para entrenar.",
    "Hoy no hace falta un entreno perfecto. Hace falta un entreno.",
    "Cinco minutos de calentamiento y ya estás dentro. ¿Empezamos?"
  ],
  // Día de entreno: dice qué día de tu rutina toca
  animaDia: [
    "Hoy toca {dia}. Empiezas con {ejercicio}: ¿le ganas a la última vez?",
    "{nombre}, hoy toca {dia}. ¡Vamos a por ello!",
    "Día de {dia}. Calienta bien y empieza con {ejercicio}.",
    "Hoy te espera {dia}. Una repetición más que la última vez ya es ganar.",
    "Toca {dia}. Yo llevo la cuenta, tú pon las ganas. 💪"
  ],
  // Según la hora (día de entreno y aún sin entrenar)
  animaManana: [
    "Madrugando, ¿eh? Así me gusta. Hoy toca entrenar.",
    "Buenos días, {nombre}. Hoy toca entrenar: desayuna bien.",
    "Hoy toca entrenar. Piensa a qué hora vas y no lo dejes para luego."
  ],
  animaNoche: [
    "Aún estás a tiempo de un entreno rápido. ¿20 minutos?",
    "{nombre}, se acaba el día y hoy tocaba entrenar. ¿Uno rapidito?",
    "Un entreno corto vale más que ninguno. ¡Todavía da tiempo!"
  ],
  animaFuerte: [
    "Llevas {dias} días sin entrenar. Hoy es buen día para volver.",
    "Las mancuernas preguntan por ti. Les he dicho que estabas en el sofá.",
    "¿Vas a estar todo el día en casa? 👀",
    "{dias} días sin pesas… Empieza suave, pero empieza."
  ],
  enfadado: [
    "¡¿Cómo que has perdido la racha?! {racha} semanas seguidas… Esta semana la recuperamos, ¿vale?",
    "Grrr… {racha} semanas de racha a la basura. Venga, levanta y empezamos otra hoy.",
    "{racha} semanas de racha y se acabó. Estoy enfadado, pero se me pasa si entrenas hoy. 😤",
    "Adiós a {racha} semanas de racha. Lo bueno: la siguiente empieza en cuanto entrenes."
  ],
  celebra: [
    "¡{peso} en {ejercicio}! Eso antes no lo levantabas. ¡Estoy orgulloso!",
    "¡Nuevo récord en {ejercicio}: {peso}! El trabajo de estas semanas se nota.",
    "¡{nombre}, récord en {ejercicio}! {peso}. Esto hay que celebrarlo.",
    "{peso} en {ejercicio}… ¡Eso es un récord! Hoy has superado a tu yo de ayer.",
    "¡Récord en {ejercicio}: {peso}! Ahora come bien, que te lo has ganado.",
    "¡{peso} en {ejercicio}! Apúntatelo: hoy eres más fuerte que nunca."
  ],
  orgulloso: [
    "Bien por entrenar hoy. Si la próxima vez acabas todas las series, me pondré amarillo.",
    "Hoy has entrenado, ¡bien! El día que hagas todas las series, me pondré amarillo de alegría.",
    "Entreno hecho, {nombre}. La próxima, todas las series y me pongo amarillo.",
    "Has venido, que es lo más difícil. La próxima vez, a por todas las series.",
    "Entreno hecho, aunque con series pendientes. La próxima, a por todas.",
    "Bien hecho hoy. La próxima vez, haz todas las series y me pondré amarillo."
  ],
  campeon: [
    "¡Entreno completo! Me he puesto amarillo de alegría. Ahora toca comer bien y dormir.",
    "Todas las series hechas. Así se construye la constancia: ¡estoy que brillo!",
    "¡Entreno completo, {nombre}! Así se hace.",
    "Todo hecho, sin dejar ni una serie. Por eso estoy amarillo. 💛",
    "Entreno completo. Hoy ya has ganado: ahora a descansar.",
    "Has terminado todo. Ahora proteína, agua y a dormir como un bebé."
  ],
  // Día de entreno con la racha en peligro: Apix habla de eso
  animaRacha: [
    "Hoy toca entrenar y esta semana te faltan {n} entrenos para salvar la racha. ¡Vamos!",
    "Te faltan {n} entrenos esta semana para salvar la racha. El de hoy es uno. ¡Vamos!",
    "La racha pide {n} entrenos más esta semana. Hoy toca, ¿empezamos?",
    "Te faltan {n} entrenos para la racha de esta semana. Empieza hoy y llegas a tiempo.",
    "{n} entrenos y salvas la racha de esta semana. Ponte hoy con uno.",
    "La racha necesita {n} entrenos más. Cada uno cuenta, empezando por hoy.",
    "Faltan {n} entrenos para salvar la racha. Si hoy cumples, mañana será más fácil."
  ],
  animaRacha1: [
    "Hoy toca entrenar: con este entreno salvas la racha de la semana. ¡Vamos!",
    "Solo te falta un entreno para salvar la racha de la semana. ¡Que sea hoy!",
    "Un entreno más y la racha está a salvo. ¡A por él!",
    "Para la racha solo te falta uno esta semana. ¿Lo hacemos hoy?",
    "Un entreno y ya tienes la racha de esta semana. Fácil, ¿no?",
    "La racha está en peligro: con un entreno más, la salvas.",
    "Hoy puedes dejar la racha a salvo con un solo entreno. ¿Vamos?",
    "Un solo entreno te separa de otra semana de racha. 🔥"
  ],
  // Sábado de descanso con 2 entrenos pendientes: solo salen si hoy también se entrena
  descansoSabado: [
    "Es sábado y te faltan {n} entrenos para la racha: uno hoy y otro mañana. ¿Te animas?"
  ],
  // Entreno solo de cardio: no tiene series, así que no se le piden
  cardioHecho: [
    "Cardio hecho, {nombre}. El corazón también se entrena.",
    "Hoy has hecho cardio, y también cuenta para la racha. ¡Bien!"
  ],
  // Al tocar a Apix (va cambiando en cada toque)
  toque: [
    "¡Eh, que me haces cosquillas!",
    "¿Qué pasa, campeón? 💪",
    "Estoy listo cuando tú lo estés.",
    "¡Choca esos cinco! ✋",
    "Hoy tiene pinta de récord.",
    "Si me sigues tocando, me pongo a hacer flexiones.",
    "Bebe agua, que se te olvida. 💧",
    "¡Cuidado, que me mueves la cinta!",
    "¿Sabías que llevo más días sin faltar que tú? Es broma… o no.",
    "Toc, toc. ¿Quién es? El día de pierna.",
    "¿Otra vez tú? Me caes bien.",
    "Si tocarme diera puntos, ya tendrías el rango Apex.",
    "Una serie más y te cuento un secreto.",
    "Mi ejercicio favorito: verte entrenar.",
    "No decepciones a Apix. 🥺",
    "Te estaba esperando. ¿Empezamos?",
    "Yo cuento las series, tú pones la fuerza.",
    "Shhh… estaba soñando con tu próximo récord.",
    "¿Me has traído un batido?",
    "He intentado levantar tu mancuerna. Mejor te la dejo a ti.",
    "Guarda el móvil y a por la siguiente. Yo no me muevo de aquí.",
    "Creo en ti. Y yo no me equivoco casi nunca."
  ],
  toqueChulo: [
    "¿Me tocas a mí en vez de tocar la barra? 😏",
    "Menos tocarme y más series.",
    "Tocar a Apix no cuenta como entreno, ¿eh?",
    "Vale, ya me has saludado. Ahora, a sudar.",
    "Con ese dedo podrías hacer dominadas.",
    "No decepciones a Apix. Se entera de todo. 👀",
    "¿Has venido a entrenar o a hacerme cosquillas?",
    "Las pesas no se levantan solas. Ya lo he comprobado.",
    "Yo ya he calentado. ¿Y tú?"
  ],
  // Día de descanso, pero esta semana aún faltan entrenos para no perder la racha
  descansoPeligro: [
    "Hoy descansas, pero esta semana te faltan {n} entrenos para no perder la racha. ¡Mañana a por ello!",
    "Hoy toca descanso, pero ojo: te faltan {n} entrenos esta semana para la racha.",
    "Descansa hoy, pero ojo: quedan {n} entrenos esta semana para la racha.",
    "Día libre, pero la racha todavía pide {n} entrenos esta semana. Organízate bien.",
    "Hoy recarga pilas: aún te faltan {n} entrenos esta semana para la racha."
  ],
  descansoPeligro1: [
    "Hoy descansas, pero esta semana te falta 1 entreno para no perder la racha. ¡Mañana a por ello!",
    "Hoy descansas, pero recuerda: falta un entreno esta semana para la racha.",
    "Hoy descansas. Solo queda 1 entreno esta semana para mantener la racha.",
    "Día libre. Mañana o pasado, 1 entreno y la racha está a salvo.",
    "Recupera hoy: te falta un único entreno para la racha de esta semana."
  ],
  // Lo mismo, pero en domingo: es el último día de la semana
  descansoDomingo: [
    "Es el último día de la semana y te faltan {n} entrenos para no perder la racha. ¿Un entreno rápido hoy?",
    "Último día de la semana y faltan {n} entrenos para la racha. Uno corto también cuenta.",
    "Domingo y quedan {n} entrenos para la racha. ¿Salvamos lo que se pueda?"
  ],
  descansoDomingo1: [
    "Es el último día de la semana y te falta 1 entreno para no perder la racha. ¿Un entreno rápido hoy?",
    "Último día y falta 1 entreno. 20 minutos y la racha sigue viva.",
    "Domingo, y te falta 1 entreno para la racha. Uno rápido y la salvas. 🔥"
  ],
  // Día de descanso según el momento del día (Apix amable). Cambia de frase por la mañana, por la tarde y por la noche.
  descansoManana: [
    "Buenos días, {nombre}. Hoy descansas: buen desayuno y a disfrutar del día.",
    "Hoy no hay pesas. Si te apetece, un paseo también suma.",
    "Hoy toca descanso. Recuperar también es entrenar.",
    "Descansa bien hoy: mañana vuelves más fuerte."
  ],
  descansoTarde: [
    "Tarde libre. Unos estiramientos de 10 minutos te sentarían genial.",
    "Día libre. El músculo crece mientras descansas.",
    "Hoy puedes tirarte en el sofá: te lo has ganado. 😴",
    "Hoy descansas, {nombre}. Estira un poco y bebe agua. 💧"
  ],
  descansoNoche: [
    "Buenas noches, {nombre}. Duerme bien: es cuando más creces.",
    "Se acaba el día de descanso. Mañana, con las pilas cargadas.",
    "Día libre. Duerme bien esta noche: ahí es donde creces.",
    "Hoy el entreno es dormir bien. Sí, eso también cuenta."
  ],
  // Entreno completo hecho por la mañana o ya de noche (Apix amable)
  campeonManana: [
    "Entreno completo y aún es por la mañana. ¡El resto del día es tuyo!",
    "Has entrenado temprano y sin dejarte nada. Ahora, un buen desayuno.",
    "Entreno hecho tan pronto. Eso es disciplina, {nombre}.",
    "Lo difícil del día ya está hecho. Ahora, a por todo lo demás. 💪"
  ],
  campeonNoche: [
    "Entreno completo. Ahora cena bien y a dormir, que es cuando creces.",
    "Buen trabajo hoy, {nombre}. Esta noche, a descansar como un campeón.",
    "Hoy ya has cumplido. Deja el móvil pronto y duerme bien. 😴"
  ],
  descanso: [
    "Hoy toca descanso. Recuperar también es entrenar.",
    "Día libre. El músculo crece mientras descansas.",
    "Descansa bien hoy: mañana vuelves más fuerte.",
    "Hoy puedes tirarte en el sofá: te lo has ganado. 😴",
    "Hoy descansas, {nombre}. Estira un poco y bebe agua. 💧",
    "Día libre. Duerme bien esta noche: ahí es donde creces.",
    "Hoy el entreno es dormir bien. Sí, eso también cuenta."
  ],
  // Salen hasta 3 días después de marcar molestias: una frase distinta cada día para que no canse
  cuida: [
    "La última vez marcaste molestias. Hoy, con calma: si duele, para y consulta a un profesional.",
    "¿Qué tal esa molestia? Si sigue, hoy mejor menos peso o cambia el ejercicio.",
    "Escucha a tu cuerpo: si algo te molesta, baja el peso o cambia de ejercicio."
  ],
  // Cuando las molestias se han marcado en el entreno de hoy
  cuidaHoy: [
    "Hoy has marcado molestias en {ejercicio}. Descansa esa zona y, el próximo día, menos peso. Si sigue doliendo, consulta a un profesional."
  ],
  reto: [
    "Te faltan {falta} {unidad} para tu reto «{reto}» y quedan {dias} días. ¡Tú puedes!",
    "Tu reto «{reto}» te espera: faltan {falta} {unidad}. ¡No lo sueltes ahora!",
    "Quedan {dias} días de reto y te faltan {falta} {unidad}. Poco a poco se llega."
  ],
  retoUltimo: [
    "¡Último día para tu reto «{reto}»! Te faltan {falta} {unidad}. Hoy es el día.",
    "Hoy acaba tu reto «{reto}». Faltan {falta} {unidad}: ¡a por ello!"
  ],
  retoConseguido: [
    "¡Reto «{reto}» conseguido! Sabía que podías. ¿Te pones otro más difícil?",
    "¡Lo has conseguido! Reto «{reto}» completado. Estoy muy orgulloso."
  ],
  sinReto: [
    "¿Y si te pones un reto? Una meta clara ayuda a no faltar. Créalo en Progreso → Mis retos.",
    "Un reto le da emoción a la semana. ¿Te creas uno en Progreso → Mis retos?"
  ],
  contento: [
    "¡Hola! Soy Apix. Cuando quieras, empezamos.",
    "Cada serie cuenta. ¿Entrenamos?",
    "¡Hola, {nombre}! ¿Qué entrenamos hoy?",
    "Aquí estoy, listo para la próxima serie.",
    "Aquí estoy. Cuando te apetezca, me avisas y entrenamos.",
    "Hoy no hay nada programado. Tú decides, {nombre}."
  ],
  // Momentos especiales (solo el día que pasan)
  hitoEntrenos: [
    "¡Entreno número {n}! Cada uno ha contado. ¡Enhorabuena, {nombre}!",
    "¡{n} entrenos conmigo! Esto ya no es suerte, es constancia."
  ],
  hitoRacha: [
    "¡{n} semanas seguidas de racha! Esto ya es un hábito. 🔥",
    "¡Racha de {n} semanas! Pocos llegan hasta aquí, {nombre}."
  ],
  vuelta: [
    "¡Has vuelto! Te echaba de menos. El entreno de hoy ya cuenta.",
    "¡Qué alegría verte otra vez, {nombre}! Lo importante es volver.",
    "¡Mira quién ha vuelto! Lo difícil ya está hecho.",
    "Volver es lo que importa. Hoy empieza otra racha."
  ],
  // Días de la semana (día de entreno y aún sin entrenar)
  lunes: [
    "Lunes de empezar fuerte. La semana es tuya.",
    "Semana nueva, {nombre}. Si empiezas el lunes, el resto de la semana es más fácil.",
    "Lunes: el que entrena hoy tiene media semana ganada.",
    "Empieza la semana. Hoy toca demostrar que el finde no te ha ablandado.",
    "Nuevo lunes, nuevos récords por romper. ¿Vamos?"
  ],
  viernes: [
    "Último entreno de la semana. Cierra fuerte y disfruta el finde.",
    "Viernes: último esfuerzo y el finde es tuyo.",
    "Cierra la semana entrenando y disfruta el descanso sin culpa.",
    "Último entreno de la semana, {nombre}. Que sea de los buenos.",
    "Viernes de entreno: el mejor plan antes del fin de semana."
  ],
  // Después del entreno de hoy
  piernaHecha: [
    "Si mañana te cuesta bajar escaleras, es que lo hiciste bien. 🦵",
    "Día de pierna hecho. Hoy subir escaleras será un deporte extremo.",
    "Pierna completada: lo que muchos se saltan, tú lo has hecho. 🦵",
    "Piernas fuertes, base fuerte. Hoy te has ganado una buena cena.",
    "Has hecho pierna. Mañana te vas a acordar en las escaleras. 😅"
  ],
  entrenoLargo: [
    "Buen trabajo, pero no hace falta vivir en el gimnasio. A veces menos es más.",
    "Entreno largo, ¿eh? Recuerda que el músculo crece descansando, no solo entrenando.",
    "Mucho rato hoy. Si puedes, descansa menos entre series y acabarás antes."
  ],
  entrenoTarde: [
    "Entrenar tan tarde puede quitarte sueño. La próxima vez, si puedes, un poco antes.",
    "Entreno nocturno hecho. Ahora cena ligera y a dormir pronto.",
    "Bien por entrenar, aunque sea tarde. Hoy, a la cama sin pantallas. 😴"
  ]
};

// Fechas especiales: una frase distinta cada día ("mes-día")
const FRASES_FIESTA = {
  "12-24": "Hoy disfruta de la cena sin culpa. Las pesas te esperan. 🎄",
  "12-25": "Hoy las pesas pueden esperar. Disfruta del día. 🎁",
  "12-31": "Último día del año. Mira hasta dónde has llegado. 🥳",
  "01-01": "Año nuevo, misma racha. Esta no se rompe. 🎆"
};
function fraseDeFiesta(fecha) {
  if (fecha.slice(5) === "01-01" && rachaSemanas() === 0) return "Año nuevo. Hoy puede empezar una racha nueva. 🎆";
  return FRASES_FIESTA[fecha.slice(5)] || "";
}

// Las mismas situaciones con el carácter «Chulo» (vacila, pero sin pasarse).
// Si una situación no está aquí, el chulo usa la frase normal (p. ej. con molestias nunca vacila).
// Frases del carácter Entrenador (Apix Pro): directas, concretas y sin adornos
// Consejos cortos del Entrenador: se turnan con tu objetivo del día
const CONSEJOS_ENTRENADOR = [
  "Antes de empezar, mira qué peso hiciste la última vez.",
  "Baja el peso controlando, sin dejarlo caer.",
  "Si la técnica se rompe, la serie ha terminado.",
  "Sube el peso poco a poco: el salto más pequeño también cuenta."
];
const MENSAJES_APIX_ENTRENADOR = {
  anima: [
    "Hoy toca entrenar. Calienta 5 minutos y empieza por el ejercicio más pesado.",
    "Sesión de hoy: técnica limpia y una repetición más que la última vez.",
    "Hoy se entrena. Descansa entre 1,5 y 3 minutos en los ejercicios grandes.",
    "Objetivo de hoy: terminar todas las series sintiendo que podrías hacer 1 o 2 repeticiones más."
  ].concat(CONSEJOS_ENTRENADOR),
  animaDia: [
    "Hoy toca {dia}. Empieza por {ejercicio} y apunta cada serie.",
    "Plan de hoy: {dia}. Primer ejercicio: {ejercicio}. Calienta con 2 series ligeras."
  ],
  lunes: [
    "Lunes, {nombre}: la semana se gana hoy. Empieza por el ejercicio más pesado.",
    "Semana nueva. Objetivo: cumplir todos los días de tu calendario."
  ],
  contento: [
    "Sin entreno programado hoy. Si te apetece, 20 minutos de cardio suave.",
    "Hoy no hay sesión. Revisa tu progreso y prepara la próxima.",
    "Sin sesión hoy. Un paseo de 30 minutos ayuda a recuperar.",
    "Día sin plan. Buen momento para revisar tu rutina.",
    "Elige tus días de entreno en el calendario y te preparo cada sesión."
  ],
  orgulloso: [
    "Sesión registrada, pero dejaste series sin hacer. La próxima vez, completa el plan.",
    "Bien por ir. La próxima vez, termina todas las series antes de subir peso.",
    "Sesión incompleta. Si te faltó tiempo, haz primero los ejercicios grandes.",
    "Faltaron series. Si te pasa a menudo, quita un ejercicio de ese día.",
    "Sesión registrada. Un plan más corto y completo vale más que uno largo a medias."
  ],
  campeon: [
    "Sesión completa. Ahora proteína y 7–9 horas de sueño: así se recupera el músculo.",
    "Todas las series hechas. Mañana descansa ese grupo muscular.",
    "Plan cumplido. Si llegaste al máximo de reps, la próxima vez toca subir peso."
  ],
  descanso: [
    "Descanso. Duerme 8 horas y toma unos 1,6–2 g de proteína por kilo de peso.",
    "Hoy no se entrena: el músculo crece durante el descanso.",
    "Día libre. 10 minutos de estiramientos suaves ayudan a recuperar.",
    "Descanso programado. Mañana rendirás más si hoy duermes bien."
  ]
};

const MENSAJES_APIX_CHULO = {
  anima: [
    "Hoy toca entrenar. Y no, mirar vídeos de gimnasio no cuenta. 😏",
    "Las pesas no se levantan solas… ni mirándolas.",
    "¿Entrenamos o seguimos mirando el móvil?",
    "Venga, {nombre}, que el sofá ya tiene tu forma.",
    "Tu excusa de hoy ya la he oído. Tres veces. 😏",
    "El gimnasio no se va a mover. Tú sí deberías."
  ],
  animaDia: [
    "Hoy toca {dia}. Ni se te ocurra saltártelo. 😏",
    "Toca {dia}. Empiezas con {ejercicio}… a ver si esta vez le subes algo.",
    "{dia}. Lo pone en tu rutina, a mí no me mires. 😏",
    "Hoy {dia}. Tienes cita con {ejercicio}. No llegues tarde. 😏",
    "Toca {dia}. Cuanto antes empieces, antes me callo."
  ],
  celebra: [
    "Vaya, {peso} en {ejercicio}. Al final no eras tan flojo. 😏",
    "¡Récord en {ejercicio}: {peso}! Vale, lo admito: me has impresionado.",
    "{peso} en {ejercicio}… ¿Seguro que no te ayudó nadie? 😏 ¡Récord!",
    "{peso} en {ejercicio}. Vale, ahora ya puedes presumir… un poquito."
  ],
  campeon: [
    "Entreno completo. Ni yo me lo esperaba. 😏",
    "Todas las series. Hoy no te puedo vacilar… y eso me fastidia.",
    "Completo. Vale, hoy te has ganado el color amarillo.",
    "Entreno completo. Me voy a tener que buscar otra cosa de la que quejarme."
  ],
  orgulloso: [
    "Has entrenado, pero te has dejado series. Medio aplauso. 👏",
    "Bien… pero la próxima vez haz todas las series y no me oirás quejarme.",
    "Las series que faltan te mandan recuerdos.",
    "Casi completo. «Casi», qué palabra tan fea. 😏",
    "Has venido, que ya es algo. Terminar era la otra mitad."
  ],
  descanso: [
    "Hoy toca descanso. No te acostumbres. 😏",
    "Día libre. Disfruta del sofá, que mañana te quiero ver sudar.",
    "Descansa, campeón. Bueno, campeón… ya veremos.",
    "Hoy descansas del gimnasio, pero no de comer bien. 😏",
    "Descanso. Hoy crecen tus músculos, aunque tú no te muevas del sofá. 😏",
    "Hoy libras. Mañana no te escapas.",
    "Día libre. Aprovecha para dormir, que buena falta te hace.",
    "Descansa, que mañana te toca sufrir un poco. 😈"
  ],
  enfadado: [
    "{racha} semanas de racha tiradas a la basura. Bravo. 👏",
    "Has perdido {racha} semanas de racha. ¿El sofá te tenía secuestrado?"
  ],
  contento: [
    "¿Qué pasa, {nombre}? ¿Hoy vienes a entrenar o a mirarme?",
    "Soy Apix y tengo más constancia que tú. De momento. 😏",
    "Aquí estoy, {nombre}. Esperando. Como siempre. 😏",
    "Sin plan para hoy. Qué casualidad, ¿no?",
    "Puedes entrenar o seguir mirándome. A mí me da igual. Bueno, no. 😏"
  ],
  lunes: ["Lunes. A nadie le gustan los lunes. A las pesas, sí. 😏", "Lunes. Ibas a empezar el lunes, ¿no? Pues es hoy. 😏", "Es lunes para todos. Tú, además, tienes pesas.", "Semana nueva. Las excusas de la pasada ya han caducado."],
  piernaHecha: ["Mañana andarás como un pingüino. Merecido.", "Pierna hecha. Mañana, las escaleras y tú tendréis una charla.", "Has hecho pierna y sigues de pie. Me sorprende.", "Hoy pierna. Mañana, sentarte será tu ejercicio más difícil. 😈"]
};

// ---------- Apix chulo ----------
// Frases de vacile en tono de colega. Solo salen si en Ajustes eliges «Carácter de Apix: Chulo».
const BURLAS_APIX = {
  sinEntrenar: ["¿Hola? ¿Sigues vivo o te has fusionado con el sofá?", "He visto caracoles con más constancia.", "Tus mancuernas han preguntado por ti. Les he dicho que no sé nada.", "Empezaba a pensar que te habías cambiado de app.", "Me estaba acostumbrando al silencio. Venga, a entrenar."],
  rachaUci: ["Tu racha está en la UCI. Yo que tú iría a visitarla."],
  sinPierna: ["Otra vez sin pierna… vas camino de ser un flamenco."],
  pechoOtraVez: ["Pecho otra vez, ¿no? Qué sorpresa."],
  incompleto: ["¿Ya está? Si acabo de sentarme…"],
  medio: ["Has hecho medio entreno. Te doy medio aplauso: 👏"],
  mismoPeso: ["Ese peso y tú ya sois pareja de hecho.", "{semanas} semanas con ese peso. ¿Le vas a poner nombre?", "La barra se aburre. Súbele un poquito, anda."],
  descansoLargo: ["¿Descansando o viendo una serie de Netflix entera?"],
  siesta: ["Si descansas más, esto cuenta como siesta."],
  vuelta: ["Mira quién ha vuelto… pensaba que te había secuestrado el sofá."]
};

// ¿Tiene Apix Pro? De momento solo se activa a mano (modo de prueba oculto en Ajustes → Apix:
// toca 7 veces el texto de abajo). Cuando exista la compra en Google Play, aquí se comprobará la compra.
function esPro() {
  return estado.ajustes.proPrueba === true;
}
// Carácter Entrenador (Apix Pro): serio, concreto y con tus datos
function apixEntrenador() {
  return esPro() && estado.ajustes.apixCaracter === "entrenador" && estado.ajustes.mascota !== false;
}
// Caracteres de Apix que se pueden elegir. El Entrenador es de Apix Pro: solo sale si está activado.
function caracteresApix() {
  const lista = [["amable", "😊 Amable"], ["chulo", "😏 Chulo (te vacila en plan colega)"]];
  if (esPro()) lista.push(["entrenador", "📋 Entrenador (Pro)"]);
  return lista;
}
function caracterElegido(a) {
  if (a.apixCaracter === "entrenador" && esPro()) return "entrenador";
  return a.apixCaracter === "chulo" ? "chulo" : "amable";
}

function apixChulo() {
  return estado.ajustes.apixCaracter === "chulo" && estado.ajustes.mascota !== false;
}

// Tienes racha, pero esta semana aún no llegas al mínimo y quedan muy pocos días
function rachaEnUci() {
  const mapa = diasPorSemana();
  const min = minimoSemanal();
  const lunes = lunesDe(hoy());
  const hechos = mapa[lunes] || 0;
  if (hechos >= min || !rachaPosible()) return false;                                   // esta semana ya cumpliste
  if ((mapa[sumarDias(lunes, -7)] || 0) < min) return false;          // no hay racha viva
  const quedan = 7 - ((new Date(hoy() + "T12:00:00").getDay() + 6) % 7);   // días que quedan, contando hoy
  return min - hechos >= quedan - 1;
}

// En los últimos 10 días has entrenado al menos 2 veces y ninguna pierna
function sinPiernaUltimamente() {
  const desde = sumarDias(hoy(), -10);
  const recientes = sesionesValidas().filter(function (x) { return x.fecha >= desde && x.ejercicios.length; });
  if (recientes.length < 2) return false;
  return !recientes.some(function (x) {
    return x.ejercicios.some(function (e) {
      return ["cuadriceps", "isquios", "gluteos"].includes(buscarEj(e.id).grupo) && e.series.some(serieValida);
    });
  });
}

// El grupo muscular con más series hechas en un entreno
function grupoPrincipal(s) {
  const cuenta = {};
  let mejor = "", max = 0;
  for (const e of s.ejercicios) {
    const g = buscarEj(e.id).grupo;
    cuenta[g] = (cuenta[g] || 0) + e.series.filter(serieValida).length;
    if (cuenta[g] > max) { max = cuenta[g]; mejor = g; }
  }
  return mejor;
}

// Semanas que llevas con el mismo peso máximo en un ejercicio (0 si no hay al menos 3 entrenos iguales)
function semanasMismoPeso(id) {
  const lista = sesionesValidas().filter(function (x) { return x.ejercicios.some(function (e) { return e.id === id; }); });
  if (lista.length < 3) return { semanas: 0, peso: 0 };
  const maxPeso = function (x) {
    let m = 0;
    for (const e of x.ejercicios) if (e.id === id) for (const y of e.series) if (serieValida(y) && y.peso > m) m = y.peso;
    return m;
  };
  const peso = maxPeso(lista[lista.length - 1]);
  if (!peso) return { semanas: 0, peso: 0 };
  let k = lista.length - 1;
  while (k > 0 && maxPeso(lista[k - 1]) === peso) k--;
  if (lista.length - k < 3) return { semanas: 0, peso: peso };
  return { semanas: Math.floor(diasEntre(lista[k].fecha, hoy()) / 7), peso: peso };
}

// Frase chula para el resumen al terminar (o "" si no toca)
function burlaResumen(s) {
  const anteriores = sesionesValidas().filter(function (x) { return x.id !== s.id && x.fecha <= s.fecha; });
  const previa = anteriores[anteriores.length - 1];
  if (previa && diasEntre(previa.fecha, s.fecha) >= 5) return mensajeDelDia(BURLAS_APIX.vuelta, s.fecha);
  if (s.prs.length) return "";                                       // con récord no se vacila
  let total = 0, hechas = 0;
  for (const e of s.ejercicios) for (const x of e.series) { total++; if (x.hecha) hechas++; }
  if (total && hechas / total < 0.35) return mensajeDelDia(BURLAS_APIX.incompleto, s.fecha);
  if (total && hechas / total < 0.7) return mensajeDelDia(BURLAS_APIX.medio, s.fecha);
  if (previa && previa.ejercicios.length && grupoPrincipal(s) === "pecho" && grupoPrincipal(previa) === "pecho") return mensajeDelDia(BURLAS_APIX.pechoOtraVez, s.fecha);
  return "";
}

// La lista de frases de una situación: la versión chula si Apix es chulo y existe
function frasesApix(clave) {
  if (apixEntrenador() && MENSAJES_APIX_ENTRENADOR[clave]) return MENSAJES_APIX_ENTRENADOR[clave];
  return (apixChulo() && MENSAJES_APIX_CHULO[clave]) || MENSAJES_APIX[clave];
}
// Tu nombre (solo el primero) para que Apix te llame por él
function nombreApix() {
  const n = (estado.perfil && estado.perfil.nombre || "").trim().split(" ")[0];
  return n || "campeón";
}
// El día de tu rutina que toca y su primer ejercicio (o null si no hay rutina)
function diaQueToca() {
  const r = estado.rutina;
  if (!r || !r.dias || !r.dias.length) return null;
  const d = r.dias[indiceSiguienteDia()];
  if (!d || !d.ejercicios.length) return null;
  // «Martes · Pecho y tríceps» → «Pecho y tríceps»
  const partes = d.nombre.split("·");
  const nombre = partes[partes.length - 1].trim() || d.nombre;
  return { dia: nombre, ejercicio: buscarEj(d.ejercicios[0].id).nombre.toLowerCase() };
}
// Entrenador: ¿llevas 3 sesiones sin mejorar en este ejercicio? (mismo o peor 1RM estimado)
function estancado(id) {
  const e = buscarEj(id);
  const mejores = [];
  for (let i = 0; i < 3; i++) {
    const u = ultimaVez(id, i);
    if (!u || u.molestias || u.cambio) return false;
    let m = 0;
    for (const s of u.series) m = Math.max(m, unaRM(cargaSerie(e, s.peso, u.fecha), s.reps));
    mejores.push(m);
  }
  // mejores[0] es la última sesión y mejores[2] la de hace tres
  return mejores[0] <= mejores[2] && mejores[1] <= mejores[2];
}
// Entrenador: frase del día con el objetivo del primer ejercicio que toca, o un aviso si te has estancado
function tocaConsejo() { return new Date().getHours() % 2 === 1; }   // horas impares: consejo; pares: tu objetivo
function consejoEntrenador(fecha) {
  // Cada dos horas toca el siguiente consejo de la lista, y cada día se empieza por uno distinto
  const dia = Math.round(new Date(fecha + "T12:00:00").getTime() / 86400000);
  return CONSEJOS_ENTRENADOR[(dia + Math.floor(new Date().getHours() / 2)) % CONSEJOS_ENTRENADOR.length];
}
function planEntrenador() {
  const r = estado.rutina;
  if (!r || !r.dias || !r.dias.length) return null;
  const d = r.dias[indiceSiguienteDia()];
  if (!d || !d.ejercicios.length) return null;
  const partes = d.nombre.split("·");
  const dia = partes[partes.length - 1].trim() || d.nombre;
  // Primero, si algún ejercicio de hoy lleva 3 sesiones sin mejorar
  for (const o of d.ejercicios) {
    if (estancado(o.id)) return rellenar(MENSAJES_APIX_ENTRENADOR_DATOS.estancado, { ejercicio: buscarEj(o.id).nombre.toLowerCase() });
  }
  const o = d.ejercicios[0];
  const e = buscarEj(o.id);
  const rec = recomendar(o.id, o);
  const datos = { dia: dia, ejercicio: e.nombre.toLowerCase(), peso: kgTexto(rec.peso), min: o.repMin, max: o.repMax };
  if (e.equipo === "corporal") return rellenar(MENSAJES_APIX_ENTRENADOR_DATOS.corporal, datos);
  if (e.asistido) return rellenar(MENSAJES_APIX_ENTRENADOR_DATOS.asistido, datos);
  return rellenar(MENSAJES_APIX_ENTRENADOR_DATOS[rec.accion] || MENSAJES_APIX_ENTRENADOR_DATOS.mantener, datos);
}
const MENSAJES_APIX_ENTRENADOR_DATOS = {
  empezar: "Hoy toca {dia}. Primera vez en {ejercicio}: empieza con {peso} kg y técnica limpia.",
  subir: "Hoy toca {dia}. Objetivo en {ejercicio}: {peso} kg × {min}. La última vez completaste todo: toca subir.",
  mantener: "Hoy toca {dia}. En {ejercicio}, mantén {peso} kg y busca {max} reps en cada serie.",
  bajar: "Hoy toca {dia}. En {ejercicio}, baja a {peso} kg y vuelve a progresar desde ahí.",
  corporal: "Hoy toca {dia}. En {ejercicio}, busca {max} reps en cada serie con buena técnica.",
  asistido: "Hoy toca {dia}. En {ejercicio}, usa {peso} kg de ayuda y busca {max} reps.",
  estancado: "Llevas 3 sesiones sin mejorar en {ejercicio}. Prueba 1 serie más o descansa 3 minutos entre series."
};

// ---------- Entrenador durante el entreno: frases con tus números ----------
const FRASES_ENTRENADOR = {
  inicio: "Objetivo de hoy: {peso} kg × {min}–{max} reps.",
  inicioCorporal: "Objetivo: {min}–{max} reps por serie con buena técnica.",
  enRango: "Serie {n}: {peso} kg × {reps}. Dentro del objetivo ({min}–{max}).",
  arriba: "Serie {n}: {reps} reps, el máximo. Si completas todas así, la próxima vez sube peso.",
  abajo: "Serie {n}: {reps} reps, por debajo de {min}. Descansa bien antes de la siguiente.",
  ejercicio: "Ejercicio terminado. Volumen: {kg} kg en {series} series.",
  record: "Récord personal|{marca}. 1RM estimado: {rm} kg.",
  finDescanso: "Descanso terminado. Respira y concéntrate en la técnica.",
  fin: "Entreno registrado. Ahora proteína y descanso.",
  resumenCompleto: "Plan cumplido: {series} series y {kg} kg de volumen total.",
  resumenIncompleto: "{series} series y {kg} kg de volumen. La próxima vez, completa todas las series del plan."
};
// Volumen (kg × reps) de las series hechas de una lista
function volumenSeries(series) {
  let v = 0;
  for (const s of series) if (s.hecha && !s.tipo) v += (s.peso || 0) * (s.reps || 0);
  return Math.round(v);
}
// Al empezar un ejercicio: el objetivo de hoy según tu última vez (la misma lógica que «subir, mantener o bajar»)
function entrenadorInicio(e) {
  const ej = buscarEj(e.id);
  const o = e.objetivo || { repMin: ej.reps[0], repMax: ej.reps[1] };
  if (ej.equipo === "corporal") return rellenar(FRASES_ENTRENADOR.inicioCorporal, { min: o.repMin, max: o.repMax });
  const rec = recomendar(e.id, o);
  return rellenar(FRASES_ENTRENADOR.inicio, { peso: kgTexto(rec.peso), min: o.repMin, max: o.repMax });
}
// Al marcar una serie: cómo ha ido frente al objetivo
function entrenadorSerie(e, si) {
  const s = e.series[si];
  const ej = buscarEj(e.id);
  const o = e.objetivo || { repMin: ej.reps[0], repMax: ej.reps[1] };
  const datos = { n: si + 1, peso: kgTexto(s.peso || 0), reps: s.reps, min: o.repMin, max: o.repMax };
  if (s.reps >= o.repMax) return rellenar(FRASES_ENTRENADOR.arriba, datos);
  if (s.reps < o.repMin) return rellenar(FRASES_ENTRENADOR.abajo, datos);
  return rellenar(FRASES_ENTRENADOR.enRango, datos);
}

// ---------- Chulo durante el entreno: vacila, pero celebra de verdad ----------
const FRASES_CHULO_ENTRENO = {
  serie: [
    "Bueno, eso cuenta. Supongo.",
    "¿Eso era todo? Venga, otra.",
    "Ni tan mal… para ser tú. 😏",
    "Serie hecha. No te acostumbres a los aplausos.",
    "Mira tú, sí que sabes levantar cosas."
  ],
  record: "¿RÉCORD? Vale, vale… lo reconozco: hoy estás fino. 🏆",
  ejercicio: "Uno menos. Los demás no se van a hacer solos.",
  finDescanso: "Se acabó el descanso. El banco te echa de menos.",
  fin: "Entreno hecho. Hoy te has ganado el sofá… un rato.",
  ultimo: "Último ejercicio. No me hagas pasar vergüenza."
};
let fraseChuloN = -1;
function fraseSerieChulo() { fraseChuloN = (fraseChuloN + 1) % FRASES_CHULO_ENTRENO.serie.length; return FRASES_CHULO_ENTRENO.serie[fraseChuloN]; }

// Entrenos y semanas de racha que se celebran
const HITOS_ENTRENOS = [10, 25, 50, 100, 150, 200, 300, 400, 500];
const HITOS_RACHA = [4, 8, 12, 26, 52];

// Elige un mensaje según el día del año (siempre el mismo durante el día)
function mensajeDelDia(lista, fecha) {
  const d = new Date((fecha || hoy()) + "T12:00:00");
  const inicioAnio = new Date(d.getFullYear() + "-01-01T12:00:00");
  const dia = Math.round((d - inicioAnio) / 86400000);
  return lista[dia % lista.length];
}

// Momento del día: 0 = mañana (6:00–13:59), 1 = tarde (14:00–19:59), 2 = noche (20:00–5:59)
function tramoDelDia(hora) {
  const h = hora === undefined ? new Date().getHours() : hora;
  if (h >= 6 && h < 14) return 0;
  if (h >= 14 && h < 20) return 1;
  return 2;
}
// Como mensajeDelDia, pero la frase cambia cada hora
// (así, si abres la app varias veces al día, Apix no repite siempre lo mismo)
function mensajeDelTramo(lista, fecha) {
  const d = new Date((fecha || hoy()) + "T12:00:00");
  const dia = Math.round((d - new Date(d.getFullYear() + "-01-01T12:00:00")) / 86400000);
  // ×7: así el día siguiente a la misma hora (o una hora antes) no sale la misma frase
  return lista[(dia * 7 + new Date().getHours()) % lista.length];
}
// Frases de descanso o de entreno completo según el momento del día (solo Apix amable; el chulo tiene las suyas)
// (de madrugada, de 0:00 a 5:59, salen las normales: el día acaba de empezar)
function frasesSegunTramo(clave, hora) {
  if (apixEntrenador() && MENSAJES_APIX_ENTRENADOR[clave]) return MENSAJES_APIX_ENTRENADOR[clave];
  if (apixChulo() && MENSAJES_APIX_CHULO[clave]) return MENSAJES_APIX_CHULO[clave];
  const h = hora === undefined ? new Date().getHours() : hora;
  const tramo = tramoDelDia(h);
  if (clave === "descanso" && h < 6) return MENSAJES_APIX.descanso;
  if (clave === "descanso") return MENSAJES_APIX[["descansoManana", "descansoTarde", "descansoNoche"][tramo]];
  if (clave === "campeon" && tramo === 0) return MENSAJES_APIX.campeonManana;
  if (clave === "campeon" && tramo === 2) return MENSAJES_APIX.campeonNoche;
  return MENSAJES_APIX[clave];
}

// Hora a la que terminaste un entreno (el id del entreno guarda el momento en que lo terminaste: "s" + milisegundos).
// Devuelve -1 si no se sabe (por ejemplo, entrenos importados).
function horaFinSesion(s) {
  const ms = Number(String(s.id).slice(1));
  if (!ms) return -1;
  return new Date(ms).getHours();
}

// Entrenos que faltan esta semana para no perder la racha (0 si ya está a salvo o si no tienes racha)
function faltanParaRacha() {
  if (rachaSemanas() === 0 || !rachaPosible()) return 0;     // si ya no da tiempo, no mete prisa
  const hechos = diasPorSemana()[lunesDe(hoy())] || 0;
  return Math.max(0, minimoSemanal() - hechos);
}

// Frase al tocar a Apix: una distinta cada vez (no repite la anterior)
// Si hoy descansas, tienes molestias o ya has entrenado, no salen las que te meten prisa.
const FRASES_DE_EMPUJE = [
  "Estoy listo cuando tú lo estés.", "Hoy tiene pinta de récord.", "Una serie más y te cuento un secreto.", "Te estaba esperando. ¿Empezamos?",
  "Yo cuento las series, tú pones la fuerza.", "Guarda el móvil y a por la siguiente. Yo no me muevo de aquí.",
  "¿Me tocas a mí en vez de tocar la barra? 😏", "Menos tocarme y más series.", "Vale, ya me has saludado. Ahora, a sudar.",
  "¿Has venido a entrenar o a hacerme cosquillas?", "Las pesas no se levantan solas. Ya lo he comprobado.", "Yo ya he calentado. ¿Y tú?"
];
let ultimaFraseToque = -1;
function fraseAlTocar(humor) {
  const todas = apixChulo() ? MENSAJES_APIX.toqueChulo : MENSAJES_APIX.toque;
  const tranquilo = ["cuida", "descanso", "campeon", "orgulloso", "celebra"].includes(humor);
  let lista = tranquilo ? todas.filter(function (f) { return !FRASES_DE_EMPUJE.includes(f); }) : todas;
  const etapa = etapaApix();
  if (etapa === 0 || etapa === 4) lista = lista.filter(function (f) { return !f.includes("cinta"); });   // Novato y Leyenda no la llevan
  let i = Math.floor(Math.random() * lista.length);
  if (i === ultimaFraseToque) i = (i + 1) % lista.length;
  ultimaFraseToque = i;
  return lista[i];
}

// Frases para salvar la racha en un día de descanso. dia: 0 = domingo … 6 = sábado.
// La semana acaba el domingo: el consejo tiene que caber en los días que quedan.
function frasesRachaDescanso(faltan, dia) {
  if (dia === 0) return faltan === 1 ? MENSAJES_APIX.descansoDomingo1 : MENSAJES_APIX.descansoDomingo;
  if (dia === 6 && faltan > 1) return MENSAJES_APIX.descansoSabado;
  if (faltan > 1) return MENSAJES_APIX.descansoPeligro;
  if (dia === 6) return MENSAJES_APIX.descansoPeligro1.filter(function (m) { return !m.includes("pasado"); });
  return MENSAJES_APIX.descansoPeligro1;
}
// Lo mismo en un día de entreno: el domingo no habla de mañana, que ya es otra semana
function frasesAnimaRacha(dia) {
  return dia === 0 ? MENSAJES_APIX.animaRacha.filter(function (m) { return !m.includes("mañana"); }) : MENSAJES_APIX.animaRacha;
}
// Frases que hablan de la hora: por la mañana (6–9) o por la noche (21–23). "" si no toca.
function fraseSegunHora(hora) {
  if (hora >= 6 && hora < 10) return "animaManana";
  return hora >= 21 ? "animaNoche" : "";
}
function textoRachaPerdida(semanas) {
  if (semanas === 1) return "Has perdido la racha, pero era de una sola semana. Entrena hoy y empezamos otra.";
  return rellenar(mensajeDelDia(frasesApix("enfadado"), hoy()), { racha: semanas });
}
function textoReto(d) {
  const ultimo = d.dias <= 1;
  if (d.falta === "1" && d.unidad !== "%") return rellenar(ultimo ? "¡Último día para tu reto «{reto}»! Solo te falta 1." : "Solo te falta 1 para tu reto «{reto}». ¡Ya casi lo tienes!", d);
  return rellenar(mensajeDelTramo(ultimo ? MENSAJES_APIX.retoUltimo : MENSAJES_APIX.reto, hoy()), d);
}

// ¿La racha corre peligro de verdad? Solo entonces Apix habla de ella (si no, decía lo mismo media semana).
// dia: 0 = lunes … 6 = domingo. Urge de viernes a domingo, o antes si ya no sobran días de entreno.
function rachaUrge(faltan, dia, cal) {
  if (faltan <= 0) return false;
  if (dia >= 4) return true;
  return cal.filter(function (d) { return d >= dia; }).length <= faltan;
}

// Mensaje de Apix en un día de descanso: si la racha está en peligro, lo dice (en vez de «día libre»)
function mensajeDescanso(hoyF) {
  const faltan = faltanParaRacha();
  const diaSemana = (new Date(hoyF + "T12:00:00").getDay() + 6) % 7;
  if (rachaUrge(faltan, diaSemana, diasDeEntreno())) return rellenar(mensajeDelTramo(frasesRachaDescanso(faltan, new Date(hoyF + "T12:00:00").getDay()), hoyF), { n: faltan });
  const mananaEntrena = diasDeEntreno().includes((diaSemana + 1) % 7);
  return mensajeDelTramo(frasesDescansoSinManana(frasesSegunTramo("descanso"), mananaEntrena), hoyF);
}
// Si mañana también descansas, fuera las frases que hablan de entrenar mañana
function frasesDescansoSinManana(lista, mananaEntrena) {
  return mananaEntrena ? lista : lista.filter(function (f) { return !/mañana/i.test(f); });
}

function rellenar(texto, datos) {
  return texto.replace(/\{(\w+)\}/g, function (m, k) { return datos[k] !== undefined ? datos[k] : m; });
}

// Racha que tenías justo antes de perderla (0 si no la has perdido esta semana)
function rachaPerdida() {
  const mapa = diasPorSemana();
  const min = minimoSemanal();
  const esta = lunesDe(hoy());
  if ((mapa[esta] || 0) >= min) return 0;                 // esta semana ya cumpliste: racha viva
  const pasada = sumarDias(esta, -7);
  if ((mapa[pasada] || 0) >= min) return 0;               // la semana pasada cumpliste: racha viva
  let lunes = sumarDias(esta, -14), n = 0;
  while ((mapa[lunes] || 0) >= min && n < 520) { n++; lunes = sumarDias(lunes, -7); }
  return n;                                               // semanas seguidas que tenías antes de fallar
}

function diasSinEntrenar() {
  const v = sesionesValidas();
  if (v.length === 0) return null;
  return diasEntre(v[v.length - 1].fecha, hoy());
}

// Reto activo más urgente que aún no has conseguido (el que acaba antes)
function retoUrgente() {
  const hoyF = hoy();
  const activos = (estado.social.retos || []).filter(function (r) {
    // Con el peso corporal Apix no mete prisa: sube y baja cada día y no conviene correr
    return retoSano(r) && r.tipo !== "peso" && r.inicio <= hoyF && r.fin >= hoyF && !retoConseguido(r) && retoPosible(r);
  });
  activos.sort(function (a, b) { return a.fin < b.fin ? -1 : 1; });
  return activos[0] || null;
}
// Reto conseguido ayer u hoy (para felicitar). El día que se ve conseguido se apunta en r.hecho:
// sin eso, un reto acabado pronto se felicitaba todos los días hasta su fecha de fin
function retoRecienConseguido() {
  const hoyF = hoy();
  return (estado.social.retos || []).find(function (r) {
    if (!retoSano(r) || r.inicio > hoyF || r.fin < sumarDias(hoyF, -2) || !retoConseguido(r)) return false;
    if (!r.hecho) r.hecho = hoyF;
    return r.hecho >= sumarDias(hoyF, -1);
  }) || null;
}
// Habla del reto cada 3 días y los 2 últimos. Un reto dura semanas: si no, diría lo mismo todos los días
function tocaHablarDelReto(r) { return diasEntre(hoy(), r.fin) <= 1 || diasEntre(r.inicio, hoy()) % 3 === 0; }
function datosReto(r) {
  const falta = faltaReto(r);
  return { reto: nombreReto(r), falta: String(falta).replace(".", ","), unidad: TIPOS_RETO[r.tipo].unidad, dias: diasEntre(hoy(), r.fin) + 1 };
}

// Un entreno está completo si se hicieron TODAS sus series (al menos una)
// «Campeón» solo si has hecho todas las series Y has batido algún récord (si no, pierde valor)
function humorResumen(s) {
  if (sesionCompleta(s) && s.prs.length) return "campeon";
  if (sesionCompleta(s) || s.prs.length) return "celebra";
  return "orgulloso";
}
function sesionCompleta(s) {
  let total = 0;
  for (const e of s.ejercicios) {
    for (const x of e.series) {
      total++;
      if (!x.hecha) return false;
    }
  }
  return total > 0;
}

// ---------- «Tu motivación»: por qué entrenas y a quién no quieres decepcionar (opcional y privado) ----------
// Será la gran novedad de la primera actualización. Hasta entonces solo sale en el modo de prueba:
// para dársela a todo el mundo, cambiar false por true.
const MOTIVACION_PARA_TODOS = false;
function motivacionActiva() { return MOTIVACION_PARA_TODOS || esPro(); }
const FRASES_MOTIVACION = {
  antesPersona: ["Hoy toca entrenar. Recuerda a quién no quieres decepcionar: {x}.", "¿Te acuerdas de lo que me dijiste? No quieres decepcionar a {x}. Vamos."],
  despuesPersona: ["Entreno hecho. Hoy no has decepcionado a {x}. 💜", "Hoy le has dado a {x} un motivo para sentir orgullo. 💜"],
  antesMi: ["Hoy toca entrenar. No te falles.", "Me dijiste que no quieres decepcionarte. Hoy es un buen día para cumplir."],
  despuesMi: ["Hoy has cumplido contigo. Puedes sentir orgullo. 💜", "Entreno hecho. Hoy no te has fallado. 💜"],
  antesMotivo: ["Acuérdate de por qué lo haces: «{x}». Vamos a entrenar.", "Me dijiste por qué entrenas: «{x}». Hoy toca demostrarlo."],
  despuesMotivo: ["Entreno hecho. Estás un paso más cerca: «{x}». 💜", "Lo de hoy también cuenta para esto: «{x}». 💜"]
};
// ¿Toca que Apix pregunte por qué entrenas? Una sola vez, si ya has hecho algún entreno y no estás entrenando
function tocaPresentarMotivacion() {
  return motivacionActiva() && estado.ajustes.mascota !== false && !estado.ajustes.motivacionVista && !estado.activa && sesionesValidas().length > 0;
}
// Lo que contesta Apix en cuanto se lo cuentas. campo: "motivo", "persona" o "los dos"
function tratoApix(campo) {
  const motivo = (estado.ajustes.motivo || "").trim().replace(/[.\s]+$/, ""), persona = (estado.ajustes.noDecepcionar || "").trim();
  if (campo === "los dos") campo = !persona ? "motivo" : !motivo ? "persona" : campo;
  const dePersona = esUnoMismo(persona) ? "No te vamos a fallar: ni yo, ni tú." : "No vamos a decepcionar a " + personaDicha(persona) + ".";
  if (campo === "motivo") return ["«" + motivo + "»", "Me lo guardo. Te lo recordaré algún día antes de entrenar."];
  if (campo === "persona") return [dePersona, "Te lo recordaré algún día antes de entrenar. Y cuando cumplas, también."];
  return [dePersona, "Y lo hacemos por esto: «" + motivo + "»."];
}
// El día que se lo cuentas (o lo cambias), Apix lo dice en Inicio
function apuntarMotivacion() { estado.ajustes.motivacionFecha = hoy(); }
function fraseDelTrato() {
  const motivo = (estado.ajustes.motivo || "").trim().replace(/[.\s]+$/, ""), persona = (estado.ajustes.noDecepcionar || "").trim();
  if (!motivacionActiva() || (!motivo && !persona)) return "";
  if (!persona) return "Ya sé por qué lo haces: «" + motivo + "». No se me olvida. 💜";
  return esUnoMismo(persona) ? "Hoy hemos hecho un trato: no te vamos a fallar. 💜" : "Hoy hemos hecho un trato: no vamos a decepcionar a " + personaDicha(persona) + ". 💜";
}
// ¿Esa persona eres tú? («A mí», «mí mismo», «myself», «moi-même»…)
function esUnoMismo(t) { return /^(a )?(m[ií]( mism[oa])?|yo( mism[oa])?|me|myself|(à )?moi([- ]m[êe]me)?|راسي|لراسي)$/i.test(t); }
// «a mi madre» → «tu madre»: lo escribes tú, pero lo dice Apix
function personaDicha(t) {
  return t.replace(/^a (?=\S)/i, "").replace(/^(mis?|my|mon|ma|mes) /i, function (m, p) { return { mi: "tu", mis: "tus", my: "your", mon: "ton", ma: "ta", mes: "tes" }[p.toLowerCase()] + " "; }).replace(/ديالي$/, "ديالك");
}
// Una o dos veces por semana: un día de entreno te lo recuerda antes y otro día te lo dice después. Cada semana cambian los días.
function momentoMotivacion(fecha) {
  const cal = diasDeEntreno().slice().sort(), n = cal.length;
  if (!n) return "";
  const dia = (new Date(fecha + "T12:00:00").getDay() + 6) % 7, semana = Math.round(diasEntre("2024-01-01", lunesDe(fecha)) / 7);
  if (n === 1) return dia === cal[0] ? (semana % 2 ? "despues" : "antes") : "";
  if (dia === cal[semana % n]) return "antes";
  return dia === cal[(semana + Math.ceil(n / 2)) % n] ? "despues" : "";
}
// La frase que tocaría («antes» o «despues»), o "" si no ha escrito nada
function fraseMotivacion(momento, fecha) {
  const a = estado.ajustes, motivo = (a.motivo || "").trim(), persona = (a.noDecepcionar || "").trim();
  if (!momento || !motivacionActiva() || (!motivo && !persona)) return "";
  const semana = Math.round(diasEntre("2024-01-01", lunesDe(fecha)) / 7);
  const conPersona = persona && (!motivo || (momento === "antes" ? semana % 2 === 0 : semana % 2 === 1));
  const tipo = !conPersona ? "Motivo" : esUnoMismo(persona) ? "Mi" : "Persona";
  const texto = conPersona ? personaDicha(persona) : motivo.replace(/[.\s]+$/, "");
  return FRASES_MOTIVACION[momento + tipo][Math.floor(semana / 2) % 2].replace("{x}", function () { return texto; });
}

// Humor y mensaje de Apix. Devuelve null si el usuario lo ha desactivado.
// Orden de prioridad: molestias → momentos especiales → entreno completo → récord → vuelta → racha perdida → hoy ya entrenaste → día de entreno → descanso → normal
function estadoMascota() {
  const r = estadoMascotaBase();
  if (r && !r.propio) r.mensaje = rellenar(r.mensaje, { nombre: nombreApix() });
  return r;
}
function estadoMascotaBase() {
  if (estado.ajustes.mascota === false) return null;
  const hoyF = hoy();
  const validas = sesionesValidas();
  const ultima = validas[validas.length - 1];

  // 0. Bienvenida: solo el día que creas el perfil y mientras no hayas entrenado
  if (estado.bienvenidaApix === hoyF && validas.length === 0) {
    return { humor: "contento", mensaje: "¡Hola! Soy Apix y estaré aquí para que cumplas tus objetivos." };
  }
  // 0b. Ha vuelto a Aprendiz por perder la racha (lo dice 2 días)
  etapaApix();
  if (estado.apixBajada && diasEntre(estado.apixBajada, hoyF) <= 1) {
    return { humor: "enfadado", mensaje: "Has perdido la racha y he vuelto a ser Aprendiz. 😤 Hay que recuperar la constancia para volver a crecer." };
  }
  // 1. Molestias recientes: nunca presionar
  if (ultima && diasEntre(ultima.fecha, hoyF) <= 3 && ultima.ejercicios.some(function (e) { return e.molestias; })) {
    if (ultima.fecha === hoyF) {
      const ej = ultima.ejercicios.find(function (e) { return e.molestias; });
      return { humor: "cuida", mensaje: rellenar(MENSAJES_APIX.cuidaHoy[0], { ejercicio: buscarEj(ej.id).nombre.toLowerCase() }) };
    }
    return { humor: "cuida", mensaje: mensajeDelTramo(MENSAJES_APIX.cuida, hoyF) };
  }
  // 1a. Momentos especiales del entreno de hoy: entreno número 10, 25, 50… o racha redonda
  if (ultima && ultima.fecha === hoyF) {
    const humorHoy = sesionCompleta(ultima) ? "campeon" : "celebra";
    if (HITOS_ENTRENOS.includes(validas.length)) return { humor: humorHoy, mensaje: rellenar(mensajeDelDia(MENSAJES_APIX.hitoEntrenos, hoyF), { n: validas.length }) };
    const semanas = rachaSemanas();
    const estaSemana = diasPorSemana()[lunesDe(hoyF)] || 0;
    if (HITOS_RACHA.includes(semanas) && estaSemana === minimoSemanal()) return { humor: humorHoy, mensaje: rellenar(mensajeDelDia(MENSAJES_APIX.hitoRacha, hoyF), { n: semanas }) };
  }
  // Hoy le has contado por qué entrenas: ese día habla de ello, aunque sea fiesta
  if (estado.ajustes.motivacionFecha === hoyF && fraseDelTrato()) return { humor: "contento", mensaje: fraseDelTrato(), propio: true };
  // 1a-bis. Fechas especiales: Nochebuena y Navidad, Nochevieja y Año Nuevo
  if (fraseDeFiesta(hoyF)) return { humor: "contento", mensaje: fraseDeFiesta(hoyF) };
  // «Tu motivación» después de entrenar (como mucho una vez por semana)
  if (ultima && ultima.fecha === hoyF && momentoMotivacion(hoyF) === "despues" && fraseMotivacion("despues", hoyF)) {
    return { humor: sesionCompleta(ultima) ? "campeon" : ultima.prs.length ? "celebra" : "orgulloso", mensaje: fraseMotivacion("despues", hoyF), propio: true };
  }
  // 1a-ter. Cómo fue el entreno de hoy (si no hubo récord, que eso es más importante):
  //         muy tarde por la noche, muy largo o de pierna
  if (ultima && ultima.fecha === hoyF && !ultima.prs.length) {
    const humorHoy = sesionCompleta(ultima) ? "campeon" : "orgulloso";
    const hora = horaFinSesion(ultima);
    if (hora >= 23 || (hora >= 0 && hora < 4)) return { humor: humorHoy, mensaje: mensajeDelTramo(MENSAJES_APIX.entrenoTarde, hoyF) };
    if (ultima.duracion > 90 && ultima.duracion < 180) return { humor: humorHoy, mensaje: mensajeDelTramo(MENSAJES_APIX.entrenoLargo, hoyF) };
    if (["cuadriceps", "isquios", "gluteos"].includes(grupoPrincipal(ultima))) return { humor: humorHoy, mensaje: mensajeDelTramo(frasesApix("piernaHecha"), hoyF) };
  }
  // 1b. Hoy has acabado el entreno completo: Apix se pone amarillo (es el premio)
  if (ultima && ultima.fecha === hoyF && sesionCompleta(ultima)) {
    return { humor: "campeon", mensaje: mensajeDelTramo(frasesSegunTramo("campeon"), hoyF) };
  }
  // ¿Hoy es día de descanso? (no está en «Mi semana» y no has entrenado hoy)
  const cal = diasDeEntreno();
  const hoyN = (new Date(hoyF + "T12:00:00").getDay() + 6) % 7;
  const esDescanso = cal.length > 0 && !cal.includes(hoyN) && !(ultima && ultima.fecha === hoyF);
  // 2. Récord en los últimos 2 días: felicitar con el ejercicio y el peso
  //    (en día de descanso solo si el récord es de hoy: ese día Apix descansa)
  // Solo el mismo día del entreno: al día siguiente Apix ya piensa en el próximo
  if (ultima && ultima.fecha === hoyF && ultima.prs.length) {
    const id = ultima.prs[0];
    const e = ultima.ejercicios.find(function (x) { return x.id === id; });
    const ej = buscarEj(id);
    const mejor = mejorSerieDe(e, ultima.fecha);
    const peso = ej.asistido ? mejor.reps + " reps con " + kgTexto(mejor.peso) + " kg de ayuda" : textoPesoReps(mejor.peso, mejor.reps);
    return { humor: "celebra", mensaje: rellenar(mensajeDelDia(frasesApix("celebra"), hoyF), { peso: peso, ejercicio: ej.nombre.toLowerCase() }) };
  }
  // 2a. Has vuelto después de una semana o más sin entrenar
  if (ultima && ultima.fecha === hoyF) {
    const previa = validas[validas.length - 2];
    if (previa && diasEntre(previa.fecha, hoyF) >= 7) return { humor: sesionCompleta(ultima) ? "campeon" : "celebra", mensaje: mensajeDelDia(MENSAJES_APIX.vuelta, hoyF) };
  }
  // 2b. Reto conseguido: felicitar
  const conseguido = retoRecienConseguido();
  if (conseguido && !(retoUrgente()) && !esDescanso) {
    return { humor: "celebra", mensaje: rellenar(conseguido.tipo === "peso" ? MENSAJES_APIX.retoConseguido[1] : mensajeDelDia(MENSAJES_APIX.retoConseguido, hoyF), datosReto(conseguido)), accion: "ver-retos" };
  }
  // 3. Racha perdida esta semana
  const perdida = rachaPerdida();
  if (perdida >= 1 && !(ultima && ultima.fecha === hoyF)) {
    return { humor: "enfadado", mensaje: textoRachaPerdida(perdida) };
  }
  // 3a. (Chulo) Racha a punto de perderse
  if (apixChulo() && !(ultima && ultima.fecha === hoyF) && rachaEnUci()) {
    return { humor: "anima", mensaje: mensajeDelDia(BURLAS_APIX.rachaUci, hoyF) };
  }
  // 3b. Reto personal en marcha: te recuerda lo que falta (si hoy no has entrenado todavía)
  //     En día de descanso solo si el reto acaba hoy o mañana
  const reto = retoUrgente();
  if (reto && tocaHablarDelReto(reto) && !(ultima && ultima.fecha === hoyF) && (!esDescanso || datosReto(reto).dias <= 1)) {
    const d = datosReto(reto);
    return { humor: "anima", mensaje: textoReto(d), accion: "ver-retos" };
  }
  // 3c-0. Aún no ha hecho ningún entreno: puede empezar cualquier día, así que no le manda descansar
  if (esDescanso && faltaPrimerEntreno()) return { humor: "anima", mensaje: "Cuando quieras hacemos tu primer entreno. Yo te acompaño." };
  // 3c. Día de descanso: Apix descansa contigo
  if (esDescanso) return { humor: "descanso", mensaje: mensajeDescanso(hoyF) };
  // 4. Hoy ya has entrenado
  if (ultima && ultima.fecha === hoyF && !ultima.ejercicios.length) return { humor: "orgulloso", mensaje: mensajeDelTramo(MENSAJES_APIX.cardioHecho, hoyF) };
  if (ultima && ultima.fecha === hoyF) return { humor: "orgulloso", mensaje: mensajeDelTramo(frasesApix("orgulloso"), hoyF) };
  // 5. Hoy toca entrenar (según tu calendario) y aún no lo has hecho
  // 4b. Recuerdo (fecha especial o mejora en tu ejercicio favorito)
  const recuerdo = recuerdoApix(hoyF);
  if (recuerdo) return { humor: "orgulloso", mensaje: recuerdo };
  if (cal.includes(hoyN)) {
    const faltan = rachaUrge(faltanParaRacha(), hoyN, cal) ? faltanParaRacha() : 0;
    if (faltan === 1) return { humor: "anima", mensaje: mensajeDelTramo(MENSAJES_APIX.animaRacha1, hoyF) };
    if (faltan > 1) return { humor: "anima", mensaje: rellenar(mensajeDelTramo(frasesAnimaRacha((hoyN + 1) % 7), hoyF), { n: faltan }) };
    // «Tu motivación» antes de entrenar (como mucho una vez por semana)
    if (momentoMotivacion(hoyF) === "antes" && fraseMotivacion("antes", hoyF)) return { humor: "anima", mensaje: fraseMotivacion("antes", hoyF), propio: true };
    const dias = diasSinEntrenar();
    if (apixChulo() && dias !== null && dias >= 3) return { humor: "anima", mensaje: mensajeDelTramo(BURLAS_APIX.sinEntrenar, hoyF) };
    if (apixChulo() && sinPiernaUltimamente()) return { humor: "anima", mensaje: mensajeDelDia(BURLAS_APIX.sinPierna, hoyF) };
    if (dias !== null && dias >= 3) return { humor: "anima", mensaje: rellenar(mensajeDelTramo(MENSAJES_APIX.animaFuerte, hoyF), { dias: dias }) };
    // Lunes, y viernes si es tu último día de entreno de la semana (no entrenas sábado ni domingo)
    // y ya has entrenado algún día esta semana (si no, «cierra fuerte la semana» no tiene sentido)
    if (hoyN === 0) return { humor: "anima", mensaje: mensajeDelTramo(frasesApix("lunes"), hoyF) };
    if (hoyN === 4 && !cal.includes(5) && !cal.includes(6) && (diasPorSemana()[lunesDe(hoyF)] || 0) > 0) return { humor: "anima", mensaje: mensajeDelTramo(MENSAJES_APIX.viernes, hoyF) };
    // Entrenador (Apix Pro): objetivo concreto con tus datos
    if (apixEntrenador()) {
      // Una hora sale tu objetivo y la siguiente un consejo, para que no diga lo mismo todo el día
      const plan = planEntrenador();
      if (plan) return { humor: "anima", mensaje: tocaConsejo() ? consejoEntrenador(hoyF) : plan };
    }
    // Por la mañana temprano o por la noche, habla de la hora
    const deLaHora = fraseSegunHora(new Date().getHours());
    if (deLaHora) return { humor: "anima", mensaje: mensajeDelTramo(MENSAJES_APIX[deLaHora], hoyF) };
    // Si tienes rutina, dice qué día toca (2 de cada 3 días, para que no sea siempre igual)
    const toca = diaQueToca();
    const numDia = Math.round((new Date(hoyF + "T12:00:00") - new Date(hoyF.slice(0, 4) + "-01-01T12:00:00")) / 86400000);
    if (toca && numDia % 3 !== 0) return { humor: "anima", mensaje: rellenar(mensajeDelTramo(frasesApix("animaDia"), hoyF), toca) };
    return { humor: "anima", mensaje: mensajeDelTramo(frasesApix("anima"), hoyF) };
  }
  // 6. Día de descanso (si llevas unos entrenos y no tienes retos, te propone uno de vez en cuando)
  if (!(estado.social.retos || []).length && validas.length >= 3 && (new Date(hoyF + "T12:00:00").getDate() % 3 === 0)) {
    return { humor: "contento", mensaje: mensajeDelTramo(MENSAJES_APIX.sinReto, hoyF), accion: "nuevo-reto" };
  }
  if (cal.length) return { humor: "descanso", mensaje: mensajeDescanso(hoyF) };
  return { humor: "contento", mensaje: mensajeDelTramo(frasesApix("contento"), hoyF) };
}

// ---------- Etapas de Apix: crece contigo, pero cuesta ----------
// Para pasar de etapa hay que cumplir TODO: entrenos, racha y rango global.
// Aprendiz se consigue con tu mejor racha y ya no se pierde.
// Fuerte, Bestia y Leyenda piden la racha ACTUAL: si pierdes la racha, Apix vuelve a Aprendiz.
const ETAPAS_APIX = [
  { nombre: "Novato", entrenos: 0, racha: 0, rango: 0 },
  { nombre: "Aprendiz", entrenos: 30, racha: 4, rango: 0 },
  { nombre: "Fuerte", entrenos: 80, racha: 8, rango: 3 },        // rango 3 = Oro
  { nombre: "Bestia", entrenos: 160, racha: 16, rango: 6 },      // rango 6 = Diamante
  { nombre: "Leyenda", entrenos: 300, racha: 26, rango: 7 }      // rango 7 = Titán
];

// La racha más larga que has tenido nunca (en semanas)
function mejorRacha() {
  const mapa = diasPorSemana();
  const validas = sesionesValidas();
  if (!validas.length) return 0;
  let lunes = lunesDe(validas[0].fecha), fin = lunesDe(hoy()), seguidas = 0, mejor = 0;
  while (lunes <= fin) {
    if ((mapa[lunes] || 0) >= minimoSemanal()) { seguidas++; if (seguidas > mejor) mejor = seguidas; }
    else if (lunes !== fin) seguidas = 0;                 // la semana actual aún no ha acabado: no rompe la racha
    lunes = sumarDias(lunes, 7);
  }
  return mejor;
}

// Lo que llevas de cada requisito
function datosEtapa() {
  const pg = puntosGlobal();
  return { entrenos: sesionesValidas().length, racha: mejorRacha(), rachaActual: rachaSemanas(), rango: pg === null ? -1 : rangoDePuntos(pg) };
}
// ¿Cumples todo lo que pide esa etapa? (de Fuerte en adelante cuenta la racha actual)
function cumpleEtapa(e, d) {
  const x = ETAPAS_APIX[e];
  const racha = e >= 2 ? (d.rachaActual !== undefined ? d.rachaActual : d.racha) : d.racha;
  return d.entrenos >= x.entrenos && racha >= x.racha && (x.rango === 0 || d.rango >= x.rango);
}
// ¿Se ha roto la racha desde que conseguiste la etapa? Mira cada semana ya terminada desde esa fecha.
function rachaRotaDesde(fecha) {
  const mapa = diasPorSemana();
  let lunes = lunesDe(fecha);
  const actual = lunesDe(hoy());
  while (lunes < actual) {
    if ((mapa[lunes] || 0) < minimoSemanal()) return true;
    lunes = sumarDias(lunes, 7);
  }
  return false;
}
// Tu etapa (0 a 4). Se guarda la más alta conseguida para que nunca baje.
let cacheEtapa = { clave: "", e: 0 };
function etapaApix() {
  if (typeof estado === "undefined" || !estado || !estado.sesiones) return 0;
  // Calcular el rango cuesta: se guarda el resultado mientras no cambien los entrenos ni el día
  const clave = estado.sesiones.length + "|" + hoy() + "|" + (estado.apixEtapa || 0) + "|" + estado.modo + "|" + (estado.perfil.peso || 0);
  if (cacheEtapa.clave === clave) return cacheEtapa.e;
  const d = datosEtapa();
  let e = 0;
  for (let i = 1; i < ETAPAS_APIX.length; i++) { if (cumpleEtapa(i, d)) e = i; else break; }
  if (estado.modo !== "demo") {
    let guardada = estado.apixEtapa || 0;
    // Perdiste la racha después de conseguir Fuerte o más: vuelve a Aprendiz
    if (guardada >= 2 && estado.apixEtapaFecha && rachaRotaDesde(estado.apixEtapaFecha)) {
      estado.apixEtapa = guardada = 1;
      estado.apixBajada = hoy();
      estado.apixEtapaFecha = hoy();
    }
    if (e > guardada) { estado.apixEtapa = e; estado.apixEtapaFecha = hoy(); }
    e = Math.max(e, estado.apixEtapa || 0);
  }
  cacheEtapa = { clave: estado.sesiones.length + "|" + hoy() + "|" + (estado.apixEtapa || 0) + "|" + estado.modo + "|" + (estado.perfil.peso || 0), e: e };
  return e;
}
// La etapa del Apix de un amigo (la publica su app)
function etapaAmigo(p) {
  const e = p && p.apix;
  return Number.isInteger(e) && e >= 0 && e <= 4 ? e : 0;
}

// ---------- Dibujo de Apix ----------
// Bolita suave morada con brillo, bracitos y patitas.
// Según el humor cambian los ojos, las cejas, la boca y algún complemento.
// Cuánto se queda en pantalla un mensaje de Apix al entrenar (en milisegundos).
// Cuantas más letras, más tiempo: mínimo 4 segundos y máximo 8.
function tiempoMensaje(texto, minimo, maximo) {
  const segunLetras = 3000 + String(texto).length * 60;
  return Math.min(maximo || 8000, Math.max(4000, minimo || 0, segunLetras));
}

let numeroApix = 0;                                  // cuántos Apix se han dibujado
function apixSVG(humor, tam, etapa) {
  const h = humor || "contento";
  if (etapa === undefined) etapa = etapaApix();       // sin decir etapa, tu Apix
  const enfadado = h === "enfadado";
  const feliz = h === "campeon" || h === "celebra";   // amarillo: entreno completo, récord o reto conseguido
  // Colores del cuerpo: morado normal, rojo si se enfada y amarillo si está feliz
  let claro = "#C9B2FF";                              // color de arriba
  let medio = "#8A5CFF";                              // color del centro
  let borde = "#5B2BE0";                              // color de abajo, brazos y patas
  if (enfadado) { claro = "#FF9A9A"; medio = "#FF4D4D"; borde = "#C81E2E"; }
  if (feliz) { claro = "#FFF4B8"; medio = "#FFD23F"; borde = "#E0A100"; }
  const tinta = "#1F2B2B";                            // ojos, cejas y boca
  numeroApix++;
  const id = "kg-" + h + "-" + etapa + "-" + numeroApix;   // id del degradado: uno por dibujo. Si dos Apix lo comparten y se esconde el primero, el otro se queda sin cuerpo
  // Las primeras etapas se dibujan más pequeñas: así se nota que crece
  const escala = [0.8, 0.88, 0.95, 1, 1][etapa] || 1;

  let s = '<svg class="apix apix-' + h + ' ' + (tam || "") + '" viewBox="-14 -20 148 144" role="img" aria-label="Apix, la mascota de Apix Gym">';
  s += '<defs><radialGradient id="' + id + '" cx="40%" cy="30%" r="80%">' +
       '<stop offset="0" stop-color="' + claro + '"/><stop offset=".6" stop-color="' + medio + '"/><stop offset="1" stop-color="' + borde + '"/></radialGradient></defs>';
  s += '<g transform="translate(60 110) scale(' + escala + ') translate(-60 -110)">';
  // Leyenda: brillo dorado y capa roja (van detrás del cuerpo)
  if (etapa >= 4) s += '<circle cx="60" cy="62" r="70" fill="#FFD25A" opacity=".10"/><circle cx="60" cy="62" r="56" fill="#FFD25A" opacity=".10"/>' +
    '<path d="M24,58 C4,84 0,104 -8,116 C18,112 40,116 60,110 C80,116 102,112 128,116 C120,104 116,84 96,58 Z" fill="#D7263D"/><path d="M24,58 C10,84 8,100 4,112 C22,110 40,113 60,108 Z" fill="#A81B2E"/>';
  // Sombra, patas y brazos
  s += '<ellipse cx="60" cy="110" rx="34" ry="4" fill="#000" opacity=".15"/>' +
       '<ellipse cx="43" cy="104" rx="9" ry="6" fill="' + borde + '"/><ellipse cx="77" cy="104" rx="9" ry="6" fill="' + borde + '"/>' +
       '<ellipse cx="16" cy="80" rx="6" ry="8" fill="' + borde + '"/><ellipse cx="104" cy="80" rx="6" ry="8" fill="' + borde + '"/>';
  // Cuerpo (cúpula redondeada) y brillo
  s += '<path d="M16,82 C14,44 38,22 60,22 C82,22 106,44 104,82 C103,98 86,104 60,104 C34,104 17,98 16,82 Z" fill="url(#' + id + ')"/>' +
       '<ellipse cx="42" cy="36" rx="12" ry="6" fill="#fff" opacity=".75" transform="rotate(-22 42 36)"/>';
  // Fuego encima de la cabeza cuando se enfada (3 llamas: roja, naranja y amarilla)
  if (enfadado) s += '<g class="apix-fuego">' +
    '<path d="M60,-14 C66,-4 78,0 76,14 C75,22 68,27 60,27 C52,27 45,22 44,14 C43,4 52,2 52,-6 C55,-2 57,0 58,4 C60,-2 58,-8 60,-14 Z" fill="#FF3B1F"/>' +
    '<path d="M60,-2 C64,5 71,8 70,16 C69,22 65,26 60,26 C55,26 51,22 50,16 C50,10 55,8 56,3 C58,6 59,8 60,10 C61,6 60,2 60,-2 Z" fill="#FF8A00"/>' +
    '<path d="M60,9 C63,13 66,16 65,20 C64,24 62,26 60,26 C58,26 56,24 55,20 C55,16 58,14 60,9 Z" fill="#FFD84A"/></g>';
  // Complementos
  if (h === "anima") s += '<path d="M22,46 Q60,34 98,46 L97,54 Q60,42 23,54 Z" fill="#FF8A3D"/><path d="M96,48 l13,-5 l-4,11 z" fill="#FF8A3D"/>';   // cinta de deporte
  if (h === "celebra" || h === "campeon") s += '<path d="M47,24 L50,12 L56,19 L60,8 L64,19 L70,12 L73,24 Z" fill="#FFD25A" stroke="#C9971A" stroke-width="1.5" stroke-linejoin="round"/>' +
                            '<circle cx="18" cy="34" r="2.5" fill="#FFD25A"/><circle cx="104" cy="30" r="2.5" fill="#FF8FB1"/><circle cx="108" cy="50" r="2" fill="#7FB8FF"/>';   // corona y confeti
  // Ojos
  if (h === "descanso") {
    s += '<path d="M39,64 q7,5 14,0 M67,64 q7,5 14,0" fill="none" stroke="' + tinta + '" stroke-width="3" stroke-linecap="round"/>' +
         '<text x="90" y="30" font-family="sans-serif" font-weight="800" font-size="13" fill="#7A4DFF">z</text><text x="100" y="18" font-family="sans-serif" font-weight="800" font-size="10" fill="#7A4DFF">z</text>';
  } else if (h === "celebra" || h === "orgulloso" || h === "campeon") {
    s += '<path d="M39,66 q7,-8 14,0 M67,66 q7,-8 14,0" fill="none" stroke="' + tinta + '" stroke-width="3.5" stroke-linecap="round"/>';   // ojos felices ^ ^
  } else {
    const baja = h === "cuida" ? 2 : 0;
    s += '<circle cx="46" cy="' + (63 + baja) + '" r="8" fill="' + tinta + '"/><circle cx="74" cy="' + (63 + baja) + '" r="8" fill="' + tinta + '"/>' +
         '<circle cx="49" cy="' + (60 + baja) + '" r="2.8" fill="#fff"/><circle cx="77" cy="' + (60 + baja) + '" r="2.8" fill="#fff"/>' +
         '<circle cx="43.5" cy="' + (66 + baja) + '" r="1.3" fill="#fff"/><circle cx="71.5" cy="' + (66 + baja) + '" r="1.3" fill="#fff"/>';
  }
  // Cejas
  if (enfadado) s += '<path d="M37,48 L53,54 M83,48 L67,54" stroke="' + tinta + '" stroke-width="3.5" stroke-linecap="round"/>';
  else if (h === "anima") s += '<path d="M39,49 L52,53 M81,49 L68,53" stroke="' + tinta + '" stroke-width="3.5" stroke-linecap="round"/>';   // cejas decididas
  else if (h === "cuida") s += '<path d="M40,52 L50,48 M80,52 L70,48" stroke="#3A1A99" stroke-width="3" stroke-linecap="round"/>';
  else if (h !== "descanso") s += '<path d="M41,49 L48,51 M79,49 L72,51" stroke="#3A1A99" stroke-width="3" stroke-linecap="round"/>';
  // Mofletes
  if (!enfadado) s += '<ellipse cx="33" cy="76" rx="8" ry="5" fill="#FF9C9C" opacity=".75"/><ellipse cx="87" cy="76" rx="8" ry="5" fill="#FF9C9C" opacity=".75"/>';
  // Boca
  if (enfadado) s += '<path d="M52,82 Q60,76 68,82" fill="none" stroke="' + tinta + '" stroke-width="3" stroke-linecap="round"/>' +
                     '<path d="M8,40 q4,-7 0,-13 M112,40 q-4,-7 0,-13" fill="none" stroke="#E02B3C" stroke-width="3" stroke-linecap="round"/>';   // vapor
  else if (h === "celebra" || h === "campeon") s += '<path d="M52,76 Q60,88 68,76 Z" fill="' + tinta + '"/><path d="M56,81 Q60,85 64,81" fill="#FF7A8F"/>';
  else if (h === "anima") s += '<path d="M50,76 Q60,87 70,76 Z" fill="' + tinta + '"/>';   // sonrisa con ganas
  else if (h === "cuida") s += '<path d="M54,80 Q60,78 66,80" fill="none" stroke="' + tinta + '" stroke-width="2.5" stroke-linecap="round"/>';
  else if (h === "descanso") s += '<ellipse cx="60" cy="79" rx="3" ry="2.5" fill="' + tinta + '"/>';
  else s += '<path d="M54,77 Q60,82 66,77" fill="none" stroke="' + tinta + '" stroke-width="2.5" stroke-linecap="round"/>';
  s += piezasEtapa(etapa, h, borde, medio);
  return s + '</g></svg>';
}

// Lo que Apix lleva puesto en cada etapa (va delante del cuerpo)
function piezasEtapa(etapa, h, borde, medio) {
  let s = "";
  const conCorona = h === "celebra" || h === "campeon";
  // Aprendiz en adelante: cinta naranja (si ya la lleva por su humor, no se repite; con corona no cabe)
  if (etapa >= 1 && etapa < 4 && h !== "anima" && h !== "enfadado" && !conCorona) s += '<path d="M22,46 Q60,34 98,46 L97,54 Q60,42 23,54 Z" fill="#FF8A3D"/><path d="M96,48 l13,-5 l-4,11 z" fill="#FF8A3D"/><path d="M98,50 l11,3 l-7,7 z" fill="#E86F22"/>';
  // Fuerte en adelante: brazos con bíceps (tapan los bracitos)
  if (etapa >= 2) {
    const brazo = function (x, d) {
      return '<g transform="translate(' + x + ',0) scale(' + d + ',1)"><path d="M0,84 C-10,84 -20,76 -18,62 C-17,52 -8,50 -4,56 C-1,48 8,50 8,60 C8,72 6,84 0,84 Z" fill="' + borde + '"/>' +
        '<ellipse cx="-7" cy="63" rx="7" ry="6" fill="' + medio + '" opacity=".9"/><ellipse cx="-9" cy="60" rx="2.6" ry="1.8" fill="#fff" opacity=".6"/></g>';
    };
    s += brazo(14, 1) + brazo(106, -1);
  }
  // Bestia en adelante: cinturón de fuerza y mancuerna
  if (etapa >= 3) {
    s += '<path d="M19,88 Q60,99 101,88 L100,97 Q60,107 20,97 Z" fill="#3A2A1C"/><rect x="53" y="89" width="14" height="12" rx="2.5" fill="#FFD25A" stroke="#C9971A" stroke-width="1.5"/>' +
      '<g transform="translate(6,42) rotate(-18)"><rect x="-10" y="-3" width="20" height="6" rx="2" fill="#B9C4D2"/><rect x="-16" y="-9" width="7" height="18" rx="2.5" fill="#2A2733" stroke="#5F6B7C" stroke-width="1.5"/><rect x="9" y="-9" width="7" height="18" rx="2.5" fill="#2A2733" stroke="#5F6B7C" stroke-width="1.5"/></g>';
  }
  // Leyenda: corona con joyas y destellos (si ya lleva corona o fuego por su humor, no se pone)
  if (etapa >= 4) {
    if (!conCorona && h !== "enfadado") s += '<path d="M41,27 L45,6 L54,18 L60,0 L66,18 L75,6 L79,27 Z" fill="#FFD25A" stroke="#C9971A" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="19" r="3" fill="#FF4D8D"/><circle cx="48" cy="21" r="2" fill="#4A9DFF"/><circle cx="72" cy="21" r="2" fill="#4A9DFF"/>';
    s += '<path d="M-6,20 l2.5,6 6,2.5 -6,2.5 -2.5,6 -2.5,-6 -6,-2.5 6,-2.5z" fill="#FFE9A8"/><path d="M124,40 l2,5 5,2 -5,2 -2,5 -2,-5 -5,-2 5,-2z" fill="#FFE9A8"/>';
  }
  return s;
}

// ---------- Recuerdos de Apix ----------
// Fechas especiales desde tu primer entreno y cuánto has mejorado en tu ejercicio favorito
function recuerdoApix(hoyF) {
  const validas = sesionesValidas();
  if (validas.length < 4) return null;
  const primera = validas[0].fecha;
  const dias = diasEntre(primera, hoyF);
  const hitos = { 7: "una semana", 30: "un mes", 91: "3 meses", 182: "medio año", 365: "un año", 730: "dos años" };
  if (hitos[dias]) return "Hoy hace " + hitos[dias] + " de tu primer entreno conmigo. ¡Mira todo lo que has hecho desde entonces!";
  // Una vez por semana (los miércoles): «hace un mes levantabas X; hoy, Y»
  if (new Date(hoyF + "T12:00:00").getDay() !== 3) return null;
  const veces = {};
  for (const s of validas) for (const e of s.ejercicios) if (buscarEj(e.id).equipo !== "corporal" && !buscarEj(e.id).asistido) veces[e.id] = (veces[e.id] || 0) + 1;
  const fav = Object.keys(veces).sort(function (a, b) { return veces[b] - veces[a]; })[0];
  if (!fav) return null;
  function mejorPeso(lista) {
    let m = 0;
    for (const s of lista) for (const e of s.ejercicios) if (e.id === fav) for (const x of e.series) if (serieValida(x) && x.peso > m) m = x.peso;
    return m;
  }
  const antes = mejorPeso(validas.filter(function (s) { const d = diasEntre(s.fecha, hoyF); return d >= 28 && d <= 45; }));
  const ahora = mejorPeso(validas.filter(function (s) { return diasEntre(s.fecha, hoyF) < 14; }));
  if (!antes || ahora <= antes) return null;
  return "Hace un mes tu mejor serie de " + buscarEj(fav).nombre.toLowerCase() + " era con " + kgTexto(antes) + " kg. Hoy, con " + kgTexto(ahora) + " kg. ¡Así se crece!";
}
