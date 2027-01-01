// =====================================================
// APIX GYM · IDIOMAS (español, inglés, francés y darija)
// La app está escrita en español. Este archivo cambia los textos de la pantalla
// al idioma elegido usando la lista de idiomas-en.js, idiomas-fr.js o idiomas-ary.js
// (index.html solo descarga la del idioma elegido; en español no descarga ninguna).
//
// Cómo funciona:
//  1. Cada vez que la app pinta algo, un "observador" (MutationObserver) lo ve.
//  2. Busca cada texto en la lista de traducciones y lo cambia.
//  3. Los números se tratan aparte: "Serie 3" se busca como "Serie {n}" y luego se vuelve a poner el 3.
// =====================================================

const IDIOMAS = { es: "Español", en: "English", fr: "Français", ary: "الدارجة · Darija (beta)" };
// ary = darija (árabe de Marruecos): fechas y meses como en Marruecos (نونبر، شتنبر…) y se lee de derecha a izquierda
const LOCALES_APP = { es: "es-ES", en: "en-GB", fr: "fr-FR", ary: "ar-MA" };
const IDIOMAS_RTL = { ary: true };
const CLAVE_IDIOMA = "apex-idioma";

// Idioma elegido. Si nunca se ha elegido, se usa el del móvil (español para catalán, gallego y euskera).
function elegirIdioma() {
  try {
    const guardado = localStorage.getItem(CLAVE_IDIOMA);
    if (guardado && IDIOMAS[guardado]) return guardado;
  } catch (e) { }
  return idiomaDelMovil((typeof navigator !== "undefined" && navigator.language) || "es");
}
// La darija está en beta: no se pone sola. Un móvil en árabe puede ser de Egipto o de otro país donde no se habla.
function idiomaDelMovil(codigo) {
  const movil = codigo.slice(0, 2).toLowerCase();
  if (movil === "fr") return "fr";
  if (["es", "ca", "gl", "eu"].includes(movil)) return "es";
  return "en";
}
var IDIOMA_ACTUAL = elegirIdioma();

function cambiarIdioma(nuevo) {
  if (!IDIOMAS[nuevo]) return;
  try { localStorage.setItem(CLAVE_IDIOMA, nuevo); } catch (e) { }
  location.reload();            // se vuelve a pintar todo ya en el idioma nuevo
}

// Textos que tienen un trozo variable ({x}): nombres de ejercicios, de personas…
// El trozo variable se traduce también si está en la lista.
const PATRONES = [
  ["Ya sé por qué lo haces: «{x}». No se me olvida. 💜", "Now I know why you do it: “{x}”. I won't forget. 💜", "Je sais maintenant pourquoi tu le fais : « {x} ». Je ne l'oublie pas. 💜", "دابا عرفت علاش كتديرها: «{x}». ما غاديش ننساها. 💜"],
  ["Hoy hemos hecho un trato: no vamos a decepcionar a {x}. 💜", "We made a deal today: we won't let down {x}. 💜", "On a conclu un marché aujourd'hui : on ne va pas décevoir {x}. 💜", "اليوم اتفقنا: ما غاديش نخيبو الظن ديال {x}. 💜"],
  ["No vamos a decepcionar a {x}.", "We won't let down {x}.", "On ne va pas décevoir {x}.", "ما غاديش نخيبو الظن ديال {x}."],
  ["Y lo hacemos por esto: «{x}».", "And this is why: “{x}”.", "Et on le fait pour ça : « {x} ».", "وكنديروها على هادشي: «{x}»."],
  ["Hoy toca entrenar. Recuerda a quién no quieres decepcionar: {x}.", "Training day. Remember who you don't want to let down: {x}.", "Aujourd'hui, on s'entraîne. Souviens-toi de qui tu ne veux pas décevoir : {x}.", "اليوم تمرين. تفكر شكون ما بغيتيش تخيب ليه الظن: {x}."],
  ["¿Te acuerdas de lo que me dijiste? No quieres decepcionar a {x}. Vamos.", "Remember what you told me? You don't want to let down {x}. Let's go.", "Tu te souviens de ce que tu m'as dit ? Tu ne veux pas décevoir {x}. Allez.", "عقلتي على شنو قلتي ليا؟ ما بغيتيش تخيب الظن ديال {x}. يالله."],
  ["Entreno hecho. Hoy no has decepcionado a {x}. 💜", "Workout done. Today you didn't let down {x}. 💜", "Séance faite. Aujourd'hui, tu n'as pas déçu {x}. 💜", "التمرين سالا. اليوم ما خيبتيش الظن ديال {x}. 💜"],
  ["Hoy le has dado a {x} un motivo para sentir orgullo. 💜", "Today you gave {x} a reason to be proud. 💜", "Aujourd'hui, tu as donné à {x} une raison de ressentir de la fierté. 💜", "اليوم عطيتي ل {x} سبب باش يفتاخر بيك. 💜"],
  ["Acuérdate de por qué lo haces: «{x}». Vamos a entrenar.", "Remember why you do it: “{x}”. Let's train.", "Souviens-toi pourquoi tu le fais : « {x} ». Allons nous entraîner.", "تفكر علاش كتديرها: «{x}». يالله نتمرنو."],
  ["Me dijiste por qué entrenas: «{x}». Hoy toca demostrarlo.", "You told me why you train: “{x}”. Today's the day to prove it.", "Tu m'as dit pourquoi tu t'entraînes : « {x} ». Aujourd'hui, prouve-le.", "قلتي ليا علاش كتتمرن: «{x}». اليوم خاصك تبينها."],
  ["Entreno hecho. Estás un paso más cerca: «{x}». 💜", "Workout done. You're one step closer: “{x}”. 💜", "Séance faite. Tu es un pas plus près : « {x} ». 💜", "التمرين سالا. قربتي بخطوة: «{x}». 💜"],
  ["Lo de hoy también cuenta para esto: «{x}». 💜", "Today counts towards this too: “{x}”. 💜", "Aujourd'hui compte aussi pour ça : « {x} ». 💜", "ديال اليوم حتى هو كيتحسب لهادشي: «{x}». 💜"],
  ["Completó {x} · {x} serie efectiva", "Completed {x} · {x} effective set", "A terminé {x} · {x} série efficace", "كمّلت {x} · {x} سيرية فعالة"],
  ["Completó {x} · {x} serie efectiva · {x} récord", "Completed {x} · {x} effective set · {x} record", "A terminé {x} · {x} série efficace · {x} record", "كمّلت {x} · {x} سيرية فعالة · {x} ريكور"],
  ["Completó {x} · {x} serie efectiva · {x} récords", "Completed {x} · {x} effective set · {x} records", "A terminé {x} · {x} série efficace · {x} records", "كمّلت {x} · {x} سيرية فعالة · {x} ريكورات"],
  ["Es la hora de entrenar. Hoy: {x}. ¡Vamos!", "Time to train. Today: {x}. Let's go!", "C'est l'heure de t'entraîner. Aujourd'hui : {x}. Allez !", "جا وقت التمرين. اليوم: {x}. يالله!"],
  ["Completó {x} · {x} serie", "Completed {x} · {x} set", "A terminé {x} · {x} série", "كمّلت {x} · {x} سيرية"],
  ["Completó {x} · {x} serie · {x} récord", "Completed {x} · {x} set · {x} record", "A terminé {x} · {x} série · {x} record", "كمّلت {x} · {x} سيرية · {x} ريكور"],
  ["Completó {x} · {x} serie · {x} récords", "Completed {x} · {x} set · {x} records", "A terminé {x} · {x} série · {x} records", "كمّلت {x} · {x} سيرية · {x} ريكورات"],
  ["Completó {x} · {x} series", "Completed {x} · {x} sets", "A terminé {x} · {x} séries", "كمّلت {x} · {x} سيريات"],
  ["Completó {x} · {x} series · {x} récord", "Completed {x} · {x} sets · {x} record", "A terminé {x} · {x} séries · {x} record", "كمّلت {x} · {x} سيريات · {x} ريكور"],
  ["Completó {x} · {x} series · {x} récords", "Completed {x} · {x} sets · {x} records", "A terminé {x} · {x} séries · {x} records", "كمّلت {x} · {x} سيريات · {x} ريكورات"],
  ["1RM: el peso que podrías levantar una sola vez. Se calcula con la fórmula {x}. Cámbiala en Ajustes.", "1RM: the weight you could lift just once. It's worked out with the {x} formula. Change it in Settings.", "1RM : le poids que tu pourrais soulever une seule fois. Il est calculé avec la formule {x}. Change-la dans Réglages.", "1RM: الوزن اللي تقدر تهز مرة وحدة. كيتحسب بالصيغة {x}. بدلها ف الإعدادات."],
  ["Para {x} necesitas una fuerza estimada de {x} a una repetición. Te vale, por ejemplo: {x}.", "For {x} you need an estimated strength of {x} for one rep. For example, this is enough: {x}.", "Pour {x}, il te faut une force estimée de {x} sur une répétition. Par exemple, ceci suffit : {x}.", "باش توصل {x} خاصك قوة تقديرية ديال {x} ف تكرار واحد. مثلا هادشي كافي: {x}."],
  ["Haz este ejercicio un día más para poder subir a {x}. Así nadie sube de rango por un solo día bueno.", "Do this exercise one more day to be able to move up to {x}. That way nobody ranks up from a single good day.", "Fais cet exercice un jour de plus pour pouvoir passer à {x}. Ainsi, personne ne monte de rang grâce à un seul bon jour.", "دير هاد التمرين نهار آخر باش تقدر تطلع ل{x}. هكا حتى واحد ما كيطلع الرتبة بنهار واحد مزيان."],
  ["Haz este ejercicio {x} días más para poder subir a {x}. Así nadie sube de rango por un solo día bueno.", "Do this exercise on {x} more days to be able to move up to {x}. That way nobody ranks up from a single good day.", "Fais cet exercice {x} jours de plus pour pouvoir passer à {x}. Ainsi, personne ne monte de rang grâce à un seul bon jour.", "دير هاد التمرين {x} أيام أخرى باش تقدر تطلع ل{x}. هكا حتى واحد ما كيطلع الرتبة بنهار واحد مزيان."],
  ["(y {x} problema más)", "(and {x} more problem)", "(et {x} autre problème)", "(و{x} مشكل آخر)"],
  ["(y {x} problemas más)", "(and {x} more problems)", "(et {x} autres problèmes)", "(و{x} مشاكل أخرى)"],
  ["{x} kg × {x} · esfuerzo {x} de 10", "{x} kg × {x} · effort {x} out of 10", "{x} kg × {x} · effort {x} sur 10", "{x} كيلو × {x} · مجهود {x} من 10"],
  ["{x} · esfuerzo {x} de 10", "{x} · effort {x} out of 10", "{x} · effort {x} sur 10", "{x} · مجهود {x} من 10"],
  ["{x} récord nuevo. Has hecho todas las series. ¡Por eso estoy amarillo!", "{x} new record. You did every set. That's why I'm yellow!", "{x} nouveau record. Tu as fait toutes les séries. C'est pour ça que je suis jaune !", "{x} ريكور جديد. درتي السيريات كاملين. على داكشي أنا صفر!"],
  ["{x} récords nuevos. Has hecho todas las series. ¡Por eso estoy amarillo!", "{x} new records. You did every set. That's why I'm yellow!", "{x} nouveaux records. Tu as fait toutes les séries. C'est pour ça que je suis jaune !", "{x} ريكورات جديدة. درتي السيريات كاملين. على داكشي أنا صفر!"],
  ["{x}: {x} series por semana. Son pocas: lo recomendado son unas {x}.", "{x}: {x} sets per week. That's too few: around {x} is recommended.", "{x} : {x} séries par semaine. C'est peu : environ {x} sont recommandées.", "{x}: {x} سيريات ف السيمانة. قليلة: المنصوح بيه تقريبا {x}."],
  ["{x}: {x} series por semana. Son demasiadas: lo recomendado son unas {x}.", "{x}: {x} sets per week. That's too many: around {x} is recommended.", "{x} : {x} séries par semaine. C'est trop : environ {x} sont recommandées.", "{x}: {x} سيريات ف السيمانة. بزاف: المنصوح بيه تقريبا {x}."],
  ["{x}: mucho trabajo el {x} ({x}) y el {x} ({x}), que son días seguidos.", "{x}: a lot of work on {x} ({x}) and {x} ({x}), which are back-to-back days.", "{x} : beaucoup de travail le {x} ({x}) et le {x} ({x}), deux jours de suite.", "{x}: خدمة بزاف نهار {x} ({x}) ونهار {x} ({x})، وهما أيام متتابعة."],
  ["{x} entrenos · guardado el {x}", "{x} workouts · saved on {x}", "{x} séances · enregistré le {x}", "{x} حصص · تسجل ف {x}"],
  ["{x} entreno · guardado el {x}", "{x} workout · saved on {x}", "{x} séance · enregistré le {x}", "{x} حصة · تسجل ف {x}"],
  ["Desde el {x}", "Since {x}", "Depuis le {x}", "من {x}"],
  ["{x} te ha pasado su rutina", "{x} sent you their routine", "{x} t'a envoyé son programme", "{x} صيفط ليك الروتين ديالو"],
  ["{x} te pasa su rutina", "{x} shares their routine with you", "{x} te partage son programme", "{x} كيعطيك الروتين ديالو"],
  ["{x} te invita a Apix Gym", "{x} invites you to Apix Gym", "{x} t'invite sur Apix Gym", "{x} كيعرض عليك Apix Gym"],
  ["«{x}» · {x} días. Crea tu perfil (1 minuto) y la verás enseguida.", "“{x}” · {x} days. Create your profile (1 minute) and you'll see it right away.", "« {x} » · {x} jours. Crée ton profil (1 minute) et tu le verras tout de suite.", "«{x}» · {x} أيام. صاوب البروفيل ديالك (دقيقة) وغادي تشوفو دغيا."],
  ["«{x}» · {x} día. Crea tu perfil (1 minuto) y la verás enseguida.", "“{x}” · {x} day. Create your profile (1 minute) and you'll see it right away.", "« {x} » · {x} jour. Crée ton profil (1 minute) et tu le verras tout de suite.", "«{x}» · {x} يوم. صاوب البروفيل ديالك (دقيقة) وغادي تشوفو دغيا."],
  ["✓ Solicitud enviada a {x}", "✓ Request sent to {x}", "✓ Demande envoyée à {x}", "✓ الطلب تصيفط ل {x}"],
  ["y {x} más", "and {x} more", "et {x} de plus", "و {x} آخرين"],
  ["Te paso mi rutina «{x}». Ábrela en Apix Gym:", "Here's my routine “{x}”. Open it in Apix Gym:", "Voici mon programme « {x} ». Ouvre-le dans Apix Gym :", "ها الروتين ديالي «{x}». حلو ف Apix Gym:"],
  ["A tu ritmo llegarías a principios de {x}.", "At your pace you'd get there in early {x}.", "À ton rythme, tu y arriverais début {x}.", "بالريتم ديالك توصل ف اللول ديال {x}."],
  ["A tu ritmo llegarías a mediados de {x}.", "At your pace you'd get there in mid {x}.", "À ton rythme, tu y arriverais mi-{x}.", "بالريتم ديالك توصل ف النص ديال {x}."],
  ["A tu ritmo llegarías a finales de {x}.", "At your pace you'd get there in late {x}.", "À ton rythme, tu y arriverais fin {x}.", "بالريتم ديالك توصل ف اللخر ديال {x}."],
  ["Tu peso objetivo ({x})", "Your goal weight ({x})", "Ton poids objectif ({x})", "الوزن اللي بغيتي ({x})"],
  ["Esta semana: {x} de {x}", "This week: {x} of {x}", "Cette semaine : {x} sur {x}", "هاد السيمانة: {x} من {x}"],
  ["con {x} sesión de un ejercicio, máximo {x}; con {x}, {x}; con {x}, {x}. Global: menos de {x} entrenos, {x}; menos de {x}, {x}.", "with {x} session of an exercise, maximum {x}; with {x}, {x}; with {x}, {x}. Overall: fewer than {x} workouts, {x}; fewer than {x}, {x}.", "avec {x} séance d’un exercice, maximum {x} ; avec {x}, {x} ; avec {x}, {x}. Global : moins de {x} séances, {x} ; moins de {x}, {x}.", "ب {x} حصة ديال شي تمرين، الماكسيموم {x}؛ ب {x}، {x}؛ ب {x}، {x}. العام: أقل من {x} حصص، {x}؛ أقل من {x}، {x}."],
  // ---- Generales ----
  ["Hola, {x}", "Hi, {x}", "Salut, {x}", "سلام، {x}"],
  ["Hoy has marcado molestias en {x}. Descansa esa zona y, el próximo día, menos peso. Si sigue doliendo, consulta a un profesional.", "Today you marked discomfort in {x}. Rest that area and use less weight next time. If it keeps hurting, see a professional.", "Aujourd'hui tu as signalé une gêne sur {x}. Repose cette zone et la prochaine fois, moins de poids. Si ça continue à faire mal, consulte un professionnel.", "اليوم علمتي على وجع ف {x}. ريّح هاد البلاصة، والمرة الجاية نقص من الوزن. إلا بقا كيوجعك، شوف شي مختص."],
  ["Tu mejor avance: {x} en {x}.", "Your best progress: {x} in {x}.", "Ton meilleur progrès : {x} en {x}.", "أحسن تقدم ديالك: {x} ف {x}."],
  ["Si mantienes la racha, llegas el {x}.", "Keep the streak and you’ll get there on {x}.", "Si tu gardes ta série, tu y arrives le {x}", "إلا بقيتي ف السلسلة، غادي توصل ف {x}."],
  ["{x}, serie {x}: {x}", "{x}, set {x}: {x}", "{x}, série {x} : {x}", "{x}، سيري {x}: {x}"],
  ["Tu mes de {x}", "Your {x}", "Ton mois de {x}", "الشهر ديالك ديال {x}"],
  ["📸 Compartir mi mes de {x}", "📸 Share my {x}", "📸 Partager mon mois de {x}", "📸 بارطاجي الشهر ديالي ديال {x}"],
  ["Es tu hora: te toca {x}. ¡Vamos!", "It's time: today is {x}. Let's go!", "C'est l'heure : aujourd'hui c'est {x}. C'est parti !", "جا الوقت ديالك: اليوم عندك {x}. يالله!"],
  ["{x} días elegidos. Tu rutina tiene {x} días: se irán turnando en orden.", "{x} days chosen. Your routine has {x} days: they'll rotate in order.", "{x} jours choisis. Ton programme a {x} jours : ils tourneront dans l'ordre.", "{x} أيام مختارين. الروتين ديالك فيه {x} أيام: غادي يتبدلو بالترتيب."],
  ["{x} días elegidos. Tu rutina tiene 1 día: lo repetirás cada vez.", "{x} days chosen. Your routine has 1 day: you'll repeat it each time.", "{x} jours choisis. Ton programme a 1 jour : tu le répéteras à chaque fois.", "{x} أيام مختارين. الروتين ديالك فيه نهار واحد: غادي تعاودو كل مرة."],
  ["1 día elegido. Tu rutina tiene {x} días: se irán turnando en orden.", "1 day chosen. Your routine has {x} days: they'll rotate in order.", "1 jour choisi. Ton programme a {x} jours : ils tourneront dans l'ordre.", "نهار واحد مختار. الروتين ديالك فيه {x} أيام: غادي يتبدلو بالترتيب."],
  ["Hoy hace {x} de tu primer entreno conmigo. ¡Mira todo lo que has hecho desde entonces!", "Today it's been {x} since your first workout with me. Look at everything you've done since!", "Aujourd'hui, ça fait {x} depuis ta première séance avec moi. Regarde tout ce que tu as fait depuis !", "اليوم دازت {x} من أول حصة ديالك معايا. شوف كلشي اللي درتي من داك الوقت!"],
  ["Hace un mes tu mejor serie de {x} era con {x} kg. Hoy, con {x} kg. ¡Así se crece!", "A month ago your best {x} set was with {x} kg. Today, with {x} kg. That's how you grow!", "Il y a un mois, ta meilleure série de {x} était à {x} kg. Aujourd'hui, à {x} kg. C'est comme ça qu'on progresse !", "شهر هادي، أحسن سيري ديال {x} كانت ب {x} كيلو. اليوم، ب {x} كيلو. هكا كيتكبر!"],
  ["¡Semana cumplida! {x} de {x} días y {x} récord.", "Week done! {x} of {x} days and {x} record.", "Semaine réussie ! {x} jours sur {x} et {x} record.", "السيمانة كملات! {x} من {x} أيام و{x} ريكورد."],
  ["¡Semana cumplida! {x} de {x} días y {x} récords.", "Week done! {x} of {x} days and {x} records.", "Semaine réussie ! {x} jours sur {x} et {x} records.", "السيمانة كملات! {x} من {x} أيام و{x} ريكوردات."],
  ["¡Semana cumplida! {x} de {x} días.", "Week done! {x} of {x} days.", "Semaine réussie ! {x} jours sur {x}.", "السيمانة كملات! {x} من {x} أيام."],
  ["Has entrenado {x} de {x} días y has batido {x} récord.", "You trained {x} of {x} days and beat {x} record.", "Tu t'es entraîné {x} jours sur {x} et tu as battu {x} record.", "تمرنتي {x} من {x} أيام وكسّرتي {x} ريكورد."],
  ["Has entrenado {x} de {x} días y has batido {x} récords.", "You trained {x} of {x} days and beat {x} records.", "Tu t'es entraîné {x} jours sur {x} et tu as battu {x} records.", "تمرنتي {x} من {x} أيام وكسّرتي {x} ريكوردات."],
  ["Has entrenado {x} de {x} días.", "You trained {x} of {x} days.", "Tu t'es entraîné {x} jours sur {x}.", "تمرنتي {x} من {x} أيام."],
  ["Has movido un {x} % más de peso que la semana anterior.", "You moved {x}% more weight than the week before.", "Tu as soulevé {x} % de poids en plus que la semaine précédente.", "هزّيتي {x} % كثر من الوزن على السيمانة اللي فاتت."],
  ["Te ha faltado trabajar: {x}.", "You didn't train: {x}.", "Tu n'as pas travaillé : {x}.", "ما خدّمتيش: {x}."],
  ["Esta semana, a por lo mismo: {x} días.", "This week, same again: {x} days.", "Cette semaine, pareil : {x} jours.", "هاد السيمانة، نفس الشي: {x} أيام."],
  ["Esta semana: {x} días. ¡Tú puedes!", "This week: {x} days. You can do it!", "Cette semaine : {x} jours. Tu peux le faire !", "هاد السيمانة: {x} أيام. راك قادر!"],
  ["La que viene, a por lo mismo: {x} días.", "Next week, same again: {x} days.", "La semaine prochaine, pareil : {x} jours.", "السيمانة الجاية، نفس الشي: {x} أيام."],
  ["Para la que viene: {x} días. ¡Tú puedes!", "For next week: {x} days. You can do it!", "Pour la semaine prochaine : {x} jours. Tu peux le faire !", "للسيمانة الجاية: {x} أيام. تقدر!"],
  ["Apix {x}", "Apix {x}", "Apix {x}", "Apix {x}"],
  ["✓ Hoy ya has entrenado · próximo: {x}", "✓ You've trained today · next: {x}", "✓ Tu t'es déjà entraîné aujourd'hui · prochain : {x}", "✓ اليوم تمرنتي · الجاي: {x}"],
  ["Siguiente: {x} →", "Next: {x} →", "Suivant : {x} →", "الجاي: {x} ←"],
  ["{x} entrenos", "{x} workouts", "{x} séances", "{x} حصص"],
  ["Racha de {x} semanas", "{x}-week streak", "Série de {x} semaines", "سلسلة ديال {x} سيمانات"],
  ["Rango global {x}", "Overall rank {x}", "Rang global {x}", "الرتبة العامة {x}"],
  ["Racha de {x} semanas seguidas", "{x} weeks in a row", "{x} semaines d'affilée", "{x} سيمانات متتابعين"],
  ["Tu racha: {x}", "Your streak: {x}", "Ta série : {x}", "السلسلة ديالك: {x}"],
  ["Tu mejor racha: {x}", "Your best streak: {x}", "Ta meilleure série : {x}", "أحسن سلسلة ديالك: {x}"],
  ["Ahora: {x}", "Now: {x}", "Maintenant : {x}", "دابا: {x}"],
  ["Etapa {x} de {x}", "Stage {x} of {x}", "Étape {x} sur {x}", "المرحلة {x} من {x}"],
  ["Muy poca gente llega hasta aquí. Siguiente etapa: {x}.", "Very few people get this far. Next stage: {x}.", "Très peu de gens arrivent jusqu'ici. Étape suivante : {x}.", "قليل اللي كيوصل لهنا. المرحلة الجاية: {x}."],
  ["Ahora es {x}", "Now it's {x}", "Maintenant c'est {x}", "دابا ولّا {x}"],
  ["Te faltan {x} pts para {x}", "{x} pts to reach {x}", "Il te manque {x} pts pour {x}", "ناقصينك {x} نقطة باش توصل {x}"],
  ["Ritmo: {x} al mes", "Pace: {x} a month", "Rythme : {x} par mois", "الريتم: {x} ف الشهر"],
  ["Animación del movimiento: {x}", "Movement animation: {x}", "Animation du mouvement : {x}", "أنيماسيون ديال الحركة: {x}"],
  ["Animación del patrón: {x}", "Pattern animation: {x}", "Animation du schéma : {x}", "أنيماسيون ديال النمط: {x}"],
  ["Academia · {x}", "Academy · {x}", "Académie · {x}", "الأكاديمية · {x}"],
  ["Nuevo récord en {x}", "New record in {x}", "Nouveau record en {x}", "ريكورد جديد ف {x}"],
  ["Series de {x}", "{x} sets", "Séries de {x}", "{x} سيريات"],
  ["Siguiente paso · {x}", "Next step · {x}", "Étape suivante · {x}", "الخطوة الجاية · {x}"],
  ["Próximo ascenso · {x}", "Next promotion · {x}", "Prochaine montée · {x}", "الترقية الجاية · {x}"],
  ["Rango {x}", "{x} rank", "Rang {x}", "رتبة {x}"],
  ["Ha subido a {x} en {x}", "Moved up to {x} in {x}", "Est passé {x} en {x}", "طلعتي ل {x} ف {x}"],
  ["Datos de @{x}", "Data from @{x}", "Données de @{x}", "الداتا ديال @{x}"],
  ["Datos de @{x} actualizados.", "@{x}’s data updated.", "Données de @{x} mises à jour.", "الداتا ديال @{x} تحدّثات."],
  ["@{x} añadido a tus amigos.", "@{x} added to your friends.", "@{x} ajouté à tes amis.", "@{x} تزاد للصحاب ديالك."],
  ["Entreno en curso · {x}", "Workout in progress · {x}", "Séance en cours · {x}", "حصة جارية · {x}"],
  ["Para tener más datos en este grupo puedes añadir: {x}", "To get more data in this group you can add: {x}", "Pour avoir plus de données dans ce groupe, tu peux ajouter : {x}", "باش تزيد الداتا ف هاد المجموعة تقدر تزيد: {x}"],
  ["Para subir, mejora tus músculos más flojos: {x}", "To move up, improve your weakest muscles: {x}", "Pour monter, améliore tes muscles les plus faibles : {x}", "باش تطلع، حسّن العضلات الضعاف ديالك: {x}"],
  ["Cambiar por {x}", "Swap for {x}", "Remplacer par {x}", "بدّل ب {x}"],
  ["✓ Cambiado por {x}", "✓ Swapped for {x}", "✓ Remplacé par {x}", "✓ تبدّل ب {x}"],
  ["Quitado: {x}. Pulsa «Deshacer» si fue sin querer.", "Removed: {x}. Tap “Undo” if it was a mistake.", "Retiré : {x}. Appuie sur « Annuler » si c’était une erreur.", "تحيّد: {x}. ضغط على “رجّع” إلا كانت غلطة."],
  ["Quitado: {x}", "Removed: {x}", "Retiré : {x}", "تحيّد: {x}"],
  ["Tu rutina actual «{x}» se sustituirá.", "Your current routine “{x}” will be replaced.", "Ton programme actuel « {x} » sera remplacé.", "الروتين الحالي ديالك “{x}” غادي يتبدّل."],
  ["El usuario «{x}» ya está cogido. Prueba con otro.", "The username “{x}” is already taken. Try another one.", "Le nom d’utilisateur « {x} » est déjà pris. Essaie un autre.", "السمية “{x}” ديجا مستعملة. جرب وحدة أخرى."],
  ["Ejercicio desconocido: {x}", "Unknown exercise: {x}", "Exercice inconnu : {x}", "تمرين ما معروفش: {x}"],
  ["Ejercicio sin series en {x}", "Exercise with no sets in {x}", "Exercice sans séries dans {x}", "تمرين بلا سيريات ف {x}"],
  ["El enlace ha caducado o ya se usó. Vuelve a pedirlo. ({x})", "The link has expired or was already used. Request it again. ({x})", "Le lien a expiré ou a déjà été utilisé. Redemande-le. ({x})", "اللينك سالا ولا تستعمل. طلبو عاوتاني. ({x})"],
  ["La copia de la nube no es válida: {x}", "The cloud backup isn’t valid: {x}", "La sauvegarde du cloud n’est pas valide : {x}", "النسخة ف السحابة ماشي صحيحة: {x}"],
  ["Si existe una cuenta con {x}, te llegará un email. Pulsa el enlace y elige una contraseña nueva.", "If there’s an account with {x}, you’ll get an email. Tap the link and choose a new password.", "S’il existe un compte avec {x}, tu recevras un e-mail. Appuie sur le lien et choisis un nouveau mot de passe.", "إلا كان كونط ب {x}، غادي يوصلك إيميل. ضغط على اللينك وختار مو دو باس جديد."],
  ["Te hemos enviado un email a {x}. Ábrelo y pulsa el enlace para activar la cuenta. Después, inicia sesión.", "We’ve sent an email to {x}. Open it and tap the link to activate your account. Then log in.", "Nous avons envoyé un e-mail à {x}. Ouvre-le et appuie sur le lien pour activer le compte. Ensuite, connecte-toi.", "صيفطنا إيميل ل {x}. حلّو وضغط على اللينك باش تفعّل الكونط ديالك. ومن بعد دخل."],
  ["Superserie: ahora {x}", "Superset: now {x}", "Superset : maintenant {x}", "سوبرسيت: دابا {x}"],
  ["Hoy toca descanso · próximo: {x}", "Rest day today · next: {x}", "Repos aujourd’hui · prochain : {x}", "اليوم راحة · الجاي: {x}"],
  ["Completó {x} · {x} series efectivas · {x} récord", "Completed {x} · {x} effective sets · {x} record", "A terminé {x} · {x} séries efficaces · {x} record", "كمّلت {x} · {x} سيريات فعالة · {x} ريكورد"],
  ["Completó {x} · {x} series efectivas · {x} récords", "Completed {x} · {x} effective sets · {x} records", "A terminé {x} · {x} séries efficaces · {x} records", "كمّلت {x} · {x} سيريات فعالة · {x} ريكوردات"],
  ["Completó {x} · {x} series efectivas · {x} récord(s)", "Completed {x} · {x} effective sets · {x} record(s)", "A terminé {x} · {x} séries efficaces · {x} record(s)", "كمّلت {x} · {x} سيريات فعالة · {x} ريكورد"],
  ["Completó {x} · {x} series efectivas", "Completed {x} · {x} effective sets", "A terminé {x} · {x} séries efficaces", "كمّلت {x} · {x} سيريات فعالة"],
  ["💪 {x} en Apix Gym · racha de {x} semanas 🔥", "💪 {x} on Apix Gym · {x}-week streak 🔥", "💪 {x} sur Apix Gym · série de {x} semaines 🔥", "💪 {x} ف Apix Gym · سلسلة {x} سيمانات 🔥"],
  ["💪 {x} en Apix Gym", "💪 {x} on Apix Gym", "💪 {x} sur Apix Gym", "💪 {x} ف Apix Gym"],
  ["{x} series hechas. Estoy orgulloso de ti.", "{x} sets done. I’m proud of you.", "{x} séries faites. Je suis fier de toi.", "{x} سيريات مدارين. فرحان بيك."],
  ["{x} récords nuevos. ¡Eres una máquina!", "{x} new records. You’re a machine!", "{x} nouveaux records. Tu es une machine !", "{x} ريكوردات جداد. نتا ماشينة!"],
  ["{x} récord nuevo. ¡Eres una máquina!", "{x} new record. You’re a machine!", "{x} nouveau record. Tu es une machine !", "{x} ريكورد جديد. نتا ماشينة!"],
  ["{x} serie hecha. Si la próxima vez acabas todas, me pondré amarillo.", "{x} set done. If you finish them all next time, I’ll turn yellow.", "{x} série faite. Si tu les termines toutes la prochaine fois, je deviendrai jaune.", "{x} سيرية مدارة. إلا كملتيهم كاملين المرة الجاية، غادي نولي صفر."],
  ["{x} series hechas. Si la próxima vez acabas todas, me pondré amarillo.", "{x} sets done. If you finish them all next time, I’ll turn yellow.", "{x} séries faites. Si tu les termines toutes la prochaine fois, je deviendrai jaune.", "{x} سيريات مدارين. إلا كمّلتيهم كاملين المرة الجاية، غادي نولّي صفر."],
  ["{x} récords nuevos. Has hecho todas las series: ¡mira qué color me has puesto!", "{x} new records. You did every set: look what colour you’ve turned me!", "{x} nouveaux records. Tu as fait toutes les séries : regarde quelle couleur tu m’as donnée !", "{x} ريكوردات جداد. درتي جميع السيريات: شوف أش من لون رديتيني!"],
  ["{x} récord nuevo. Has hecho todas las series: ¡mira qué color me has puesto!", "{x} new record. You did every set: look what colour you’ve turned me!", "{x} nouveau record. Tu as fait toutes les séries : regarde quelle couleur tu m’as donnée !", "{x} ريكورد جديد. درتي جميع السيريات: شوف أش من لون رديتيني!"],
  ["{x} récords nuevos. ¡Eres una máquina! Si acabas todas las series, me pondré amarillo.", "{x} new records. You’re a machine! If you finish every set, I’ll turn yellow.", "{x} nouveaux records. Tu es une machine ! Si tu termines toutes les séries, je deviendrai jaune.", "{x} ريكوردات جداد. نتا ماشينة! إلا كمّلتي جميع السيريات، غادي نولّي صفر."],
  ["{x} récord nuevo. ¡Eres una máquina! Si acabas todas las series, me pondré amarillo.", "{x} new record. You’re a machine! If you finish every set, I’ll turn yellow.", "{x} nouveau record. Tu es une machine ! Si tu termines toutes les séries, je deviendrai jaune.", "{x} ريكورد جديد. نتا ماشينة! إلا كمّلتي جميع السيريات، غادي نولّي صفر."],
  ["Se han importado {x} entrenos.", "{x} workouts were imported.", "{x} séances ont été importées.", "تدار الإمبور ل {x} حصص."],
  ["Tu última copia es de hace {x} días.", "Your last backup is {x} days old.", "Ta dernière sauvegarde date d’il y a {x} jours.", "آخر نسخة احتياطية ديالك عندها {x} أيام."],
  ["Elige exactamente {x} días (llevas {x}).", "Choose exactly {x} days (you have {x}).", "Choisis exactement {x} jours (tu en as {x}).", "ختار بالضبط {x} أيام (عندك {x})."],
  ["Elige exactamente {x} días.", "Choose exactly {x} days.", "Choisis exactement {x} jours.", "ختار بالضبط {x} أيام."],
  ["Elige {x} días (llevas {x}).", "Choose {x} days (you have {x}).", "Choisis {x} jours (tu en as {x}).", "ختار {x} أيام (عندك {x})."],
  ["{x} dura unos {x} min (tienes {x}).", "{x} takes about {x} min (you have {x}).", "{x} dure environ {x} min (tu en as {x}).", "{x} كياخد تقريبا {x} دقيقة (عندك {x})."],
  ["{x} no tiene ejercicios.", "{x} has no exercises.", "{x} n’a pas d’exercices.", "{x} ما فيه حتى تمرين."],
  ["{x} se ha cambiado por {x} en {x}.", "{x} was swapped for {x} on {x}.", "{x} a été remplacé par {x} le {x}.", "{x} تبدّل ب {x} ف {x}."],
  ["{x} tiene carga alta el {x} ({x}) y el {x} ({x}), días seguidos.", "{x} gets a heavy load on {x} ({x}) and {x} ({x}), back-to-back days.", "{x} a une forte charge le {x} ({x}) et le {x} ({x}), des jours consécutifs.", "{x} كياخد شارج تقيلة ف {x} ({x}) و{x} ({x})، أيام متتابعين."],
  ["{x}: escribe un valor entre {x} y {x} cm.", "{x}: enter a value between {x} and {x} cm.", "{x} : écris une valeur entre {x} et {x} cm.", "{x}: كتب قيمة بين {x} و{x} cm."],
  ["{x}: RPE no válido.", "{x}: invalid RPE.", "{x} : RPE non valide.", "{x}: RPE ماشي صحيح."],
  ["{x}: {x} series por semana (recomendado unas {x}).", "{x}: {x} sets per week (about {x} recommended).", "{x} : {x} séries par semaine (environ {x} recommandées).", "{x}: {x} سيريات ف السيمانة (المنصوح بيه تقريبا {x})."],
  ["{x}: {x} series/semana, demasiado volumen ({x}).", "{x}: {x} sets/week, too much volume ({x}).", "{x} : {x} séries/semaine, trop de volume ({x}).", "{x}: {x} سيريات/سيمانة، حجم بزاف ({x})."],
  ["{x}: {x} series/semana, por debajo de lo recomendado ({x}).", "{x}: {x} sets/week, below the recommended amount ({x}).", "{x} : {x} séries/semaine, en dessous du recommandé ({x}).", "{x}: {x} سيريات/سيمانة، تحت داكشي اللي كينصحو بيه ({x})."],
  ["{x}: {x} sesiones comparables en {x} días sin superar tu mejor marca ({x} de {x}RM).", "{x}: {x} comparable sessions in {x} days without beating your best lift ({x} of {x}RM).", "{x} : {x} séances comparables en {x} jours sans battre ta meilleure marque ({x} de {x}RM).", "{x}: {x} حصص كيتقارنو ف {x} أيام بلا ما تفوت أحسن حمل ديالك ({x} من {x}RM)."],
  ["Llevas el {x} % del camino a {x}", "You're {x}% of the way to {x}", "Tu as fait {x} % du chemin vers {x}", "قطعتي {x} % من الطريق ل {x}"],
  ["Completa {x} entrenos más para poder pasar de {x}.", "Complete {x} more workouts to be able to move past {x}.", "Termine {x} séances de plus pour pouvoir dépasser {x}.", "كمّل {x} حصص أخرى باش تقدر تفوت {x}."],
  ["Completa 1 entreno más para poder pasar de {x}.", "Complete 1 more workout to be able to move past {x}.", "Termine 1 séance de plus pour pouvoir dépasser {x}.", "كمّل حصة وحدة أخرى باش تقدر تفوت {x}."],
  ["Para subir, entrena también: {x}", "To move up, also train: {x}", "Pour monter, entraîne aussi : {x}", "باش تطلع، خدّم حتى: {x}"],
  ["Ejemplo con tu peso ({x} kg)", "Example with your weight ({x} kg)", "Exemple avec ton poids ({x} kg)", "مثال بالوزن ديالك ({x} كيلو)"],
  ["{x}% hacia {x}", "{x}% towards {x}", "{x}% vers {x}", "{x}% ل {x}"],
  ["{x} de {x} superadas", "{x} of {x} passed", "{x} sur {x} réussis", "{x} من {x} داز"],
  ["Hoy acaba tu reto «{x}». ¡A por él!", "Your challenge “{x}” ends today. Go for it!", "Ton défi « {x} » se termine aujourd’hui. Fonce !", "التحدي ديالك “{x}” كيسالي اليوم. يالله!"],
  ["Tu rango global está limitado a {x} hasta completar {x} entrenos válidos (llevas {x}).", "Your overall rank is capped at {x} until you complete {x} valid workouts (you have {x}).", "Ton rang global est plafonné à {x} jusqu’à {x} séances valides (tu en as {x}).", "الرتبة العامة ديالك محدودة ف {x} حتى تكمّل {x} حصص صالحين (عندك {x})."],
  ["Te faltan datos de {x}. Cada músculo sin datos cuenta {x} en el global.", "You’re missing data for {x}. Each muscle without data counts {x} in the overall rank.", "Il te manque des données pour {x}. Chaque muscle sans données compte {x} dans le global.", "ناقصاك الداتا ف {x}. كل عضلة بلا داتا كتحسب {x} ف الرتبة العامة."],
  ["Necesitas {x} sesión(es) más con este ejercicio para poder subir a {x}. El tope evita subir de rango con un solo día bueno.", "You need {x} more session(s) with this exercise to be able to move up to {x}. The cap stops you ranking up with a single good day.", "Il te faut {x} séance(s) de plus avec cet exercice pour pouvoir monter à {x}. Le plafond évite de monter de rang avec un seul bon jour.", "خاصك {x} حصص أخرى بهاد التمرين باش تقدر تطلع ل {x}. الحد كيمنعك تطلع بنهار مزيان واحد."],
  ["Para {x} necesitas una {x}RM estimada de {x}. Por ejemplo: {x}.", "For {x} you need an estimated {x}RM of {x}. For example: {x}.", "Pour {x} il te faut un {x}RM estimé de {x}. Par exemple : {x}.", "باش توصل ل {x} خاصك {x}RM مقدّرة ديال {x}. مثلا: {x}."],
  ["{x} de ayuda × {x}", "{x} of assistance × {x}", "{x} d’aide × {x}", "{x} ديال المساعدة × {x}"],
  ["{x} de lastre × {x}", "{x} of extra weight × {x}", "{x} de lest × {x}", "{x} ديال الوزن الزايد × {x}"],
  ["{x} reps con {x} kg de ayuda", "{x} reps with {x} kg of assistance", "{x} reps avec {x} kg d’aide", "{x} ريبات ب {x} كيلو ديال المساعدة"],
  ["La ayuda ({x} kg) no puede ser igual o mayor que tu peso corporal.", "The assistance ({x} kg) can’t be equal to or greater than your body weight.", "L’aide ({x} kg) ne peut pas être égale ou supérieure à ton poids du corps.", "المساعدة ({x} كيلو) ما تقدرش تكون بحال ولا كثر من الوزن ديال جسمك."],
  ["¿Lo has escrito en libras? {x} lb son {x} kg.", "Did you write it in pounds? {x} lb is {x} kg.", "Tu l’as écrit en livres ? {x} lb font {x} kg.", "كتبتيها بالليبرات؟ {x} lb هي {x} كيلو."],
  ["Es un {x} % más que tu máximo ({x} kg).", "That’s {x} % more than your max ({x} kg).", "C’est {x} % de plus que ton maximum ({x} kg).", "هادا {x} % كثر من الماكس ديالك ({x} كيلو)."],
  ["Son muchas más repeticiones de las previstas ({x}).", "That’s many more reps than planned ({x}).", "C’est beaucoup plus de répétitions que prévu ({x}).", "هادو ريبات كثر بزاف من المخطط ({x})."],
  ["Tu esfuerzo medio esta semana es muy alto (RPE {x}).", "Your average effort this week is very high (RPE {x}).", "Ton effort moyen cette semaine est très élevé (RPE {x}).", "المجهود المتوسط ديالك هاد السيمانة عالي بزاف (RPE {x})."],
  ["Llegaste a {x} reps en todas las series. Repítelo una vez más para confirmar antes de subir.", "You hit {x} reps on every set. Do it once more to confirm before going up.", "Tu as fait {x} reps sur toutes les séries. Refais-le une fois pour confirmer avant d’augmenter.", "وصلتي ل {x} ريبات ف كل سيري. عاودها مرة أخرى باش تأكد قبل ما تطلع."],
  ["Completaste todas las series en {x} reps. Quita {x} kg de ayuda (de {x} kg a {x} kg).", "You completed every set at {x} reps. Remove {x} kg of assistance (from {x} kg to {x} kg).", "Tu as terminé toutes les séries à {x} rép. Retire {x} kg d’aide (de {x} kg à {x} kg).", "كمّلتي جميع السيريات ب {x} ريبات. نقّص {x} كيلو ديال المساعدة (من {x} كيلو ل {x} كيلو)."],
  ["Completaste todas las series en {x} reps. Quita {x} kg de ayuda en cada serie.", "You completed every set at {x} reps. Remove {x} kg of assistance from each set.", "Tu as terminé toutes les séries à {x} rép. Retire {x} kg d’aide à chaque série.", "كمّلتي جميع السيريات ب {x} ريبات. نقّص {x} كيلو ديال المساعدة من كل سيرية."],
  ["Completaste todas las series en {x} reps. Sube a {x} kg.", "You completed every set at {x} reps. Go up to {x} kg.", "Tu as terminé toutes les séries à {x} rép. Passe à {x} kg.", "كمّلتي جميع السيريات ب {x} ريبات. طلع ل {x} كيلو."],
  ["Dos sesiones seguidas por debajo de {x} reps. Añade {x} kg de ayuda y vuelve a progresar.", "Two sessions in a row below {x} reps. Add {x} kg of assistance and progress again.", "Deux séances d’affilée en dessous de {x} rép. Ajoute {x} kg d’aide et repars.", "جوج حصص ورا بعضياتهم تحت {x} ريبات. زيد {x} كيلو ديال المساعدة وتقدم عاوتاني."],
  ["Dos sesiones seguidas por debajo de {x} reps. Baja un {x} % y vuelve a progresar.", "Two sessions in a row below {x} reps. Drop {x} % and progress again.", "Deux séances d’affilée en dessous de {x} rép. Baisse de {x} % et repars.", "جوج حصص ورا بعضياتهم تحت {x} ريبات. نقّص {x} % وتقدم عاوتاني."],
  ["No llegaste a {x} reps en varias series. Mantén el peso hasta conseguirlo.", "You didn’t reach {x} reps on several sets. Keep the weight until you do.", "Tu n’as pas atteint {x} reps sur plusieurs séries. Garde le poids jusqu’à y arriver.", "ما وصلتيش ل {x} ريبات ف بزاف ديال السيريات. بقى ف نفس الوزن حتى توصل."],
  ["Subir {x} kg sería un +{x} %. Primero suma repeticiones (hasta {x}) y luego sube.", "Adding {x} kg would be +{x} %. First add reps (up to {x}) and then go up.", "Ajouter {x} kg ferait +{x} %. Ajoute d’abord des répétitions (jusqu’à {x}) puis augmente.", "زيادة {x} كيلو غادي تكون +{x} %. اللول زيد الريبات (حتى ل {x}) ومن بعد طلع."],
  ["Serie descendente: baja a {x} kg y sigue sin descansar", "Drop set: go down to {x} kg and keep going without rest", "Série dégressive : descends à {x} kg et continue sans repos", "دروب سيت: نقّص ل {x} كيلو وكمّل بلا راحة"],
  ["Serie descendente: sube la ayuda a {x} kg y sigue sin descansar", "Drop set: raise the assistance to {x} kg and keep going without rest", "Série dégressive : monte l’aide à {x} kg et continue sans repos", "دروب سيت: زيد المساعدة ل {x} كيلو وكمّل بلا راحة"],
  ["🏆 ¡Récord personal! {x}", "🏆 Personal record! {x}", "🏆 Record personnel ! {x}", "🏆 ريكورد شخصي! {x}"],
  ["{x} kg × {x}. Eso antes no lo levantabas.", "{x} kg × {x}. You couldn’t lift that before.", "{x} kg × {x}. Avant, tu ne soulevais pas ça.", "{x} كيلو × {x}. هادشي ما كنتيش كتقدر ترفعو قبل."],
  ["{x}. Eso antes no te salía.", "{x}. You couldn’t do that before.", "{x}. Avant, tu n’y arrivais pas.", "{x}. هادشي ما كانش كيخرج ليك من قبل."],
  ["Siguiente: {x}", "Next: {x}", "Suivant : {x}", "الجاي: {x}"],
  ["✓ Copia descargada: {x}", "✓ Backup downloaded: {x}", "✓ Sauvegarde téléchargée : {x}", "✓ النسخة الاحتياطية تيليشارجات: {x}"],
  ["✓ Descanso de {x}: {x} s", "✓ Rest for {x}: {x} s", "✓ Repos pour {x} : {x} s", "✓ الراحة ديال {x}: {x} ث"],
  ["✓ Guardado en la nube el {x}.", "✓ Saved to the cloud on {x}.", "✓ Enregistré dans le cloud le {x}.", "✓ تحفظ ف السحابة ف {x}."],
  ["✓ Guardado en la nube hace {x} min.", "✓ Saved to the cloud {x} min ago.", "✓ Enregistré dans le cloud il y a {x} min.", "✓ تحفظ ف السحابة هادي {x} دقيقة."],
  ["✓ Guardado en la nube hace {x} h.", "✓ Saved to the cloud {x} h ago.", "✓ Enregistré dans le cloud il y a {x} h.", "✓ تحفظ ف السحابة هادي {x} ساعة."],
  ["✓ {x} kg en las series pendientes", "✓ {x} kg on the remaining sets", "✓ {x} kg sur les séries restantes", "✓ {x} كيلو ف السيريات اللي باقين"],
  ["+{x} serie (ahora {x})", "+{x} set (now {x})", "+{x} série (maintenant {x})", "+{x} سيري (دابا {x})"],
  ["−{x} serie (ahora {x})", "−{x} set (now {x})", "−{x} série (maintenant {x})", "−{x} سيري (دابا {x})"],
  ["🗑 Borrar serie {x}", "🗑 Delete set {x}", "🗑 Supprimer la série {x}", "🗑 مسح السيري {x}"],
  ["Paso {x} de {x}", "Step {x} of {x}", "Étape {x} sur {x}", "الخطوة {x} من {x}"],
  ["🔥 Racha de {x} semanas · {x} entrenos", "🔥 {x}-week streak · {x} workouts", "🔥 Série de {x} semaines · {x} séances", "🔥 سلسلة {x} سيمانات · {x} حصص"],
  ["🔥 Racha de {x} semana · {x} entrenos", "🔥 {x}-week streak · {x} workouts", "🔥 Série de {x} semaine · {x} séances", "🔥 سلسلة {x} سيمانات · {x} حصص"],
  ["🔥 Racha de {x} semanas · {x} entreno", "🔥 {x}-week streak · {x} workout", "🔥 Série de {x} semaines · {x} séance", "🔥 سلسلة {x} سيمانات · {x} حصة"],
  ["{x} entrenos · {x} series · {x} kg · 🏆 {x}", "{x} workouts · {x} sets · {x} kg · 🏆 {x}", "{x} séances · {x} séries · {x} kg · 🏆 {x}", "{x} حصص · {x} سيريات · {x} كيلو · 🏆 {x}"],
  ["{x} entrenos · {x} series · {x} kg", "{x} workouts · {x} sets · {x} kg", "{x} séances · {x} séries · {x} kg", "{x} حصص · {x} سيريات · {x} كيلو"],
  ["{x} entreno · {x} serie · {x} kg · 🏆 {x}", "{x} workout · {x} set · {x} kg · 🏆 {x}", "{x} séance · {x} série · {x} kg · 🏆 {x}", "{x} حصة · {x} سيرية · {x} كيلو · 🏆 {x}"],
  ["{x} entreno · {x} serie · {x} kg", "{x} workout · {x} set · {x} kg", "{x} séance · {x} série · {x} kg", "{x} حصة · {x} سيرية · {x} كيلو"],
  ["{x} entreno · {x} series · {x} kg · 🏆 {x}", "{x} workout · {x} sets · {x} kg · 🏆 {x}", "{x} séance · {x} séries · {x} kg · 🏆 {x}", "{x} حصة · {x} سيريات · {x} كيلو · 🏆 {x}"],
  ["{x} entreno · {x} series · {x} kg", "{x} workout · {x} sets · {x} kg", "{x} séance · {x} séries · {x} kg", "{x} حصة · {x} سيريات · {x} كيلو"],
  ["Semana del {x}", "Week of {x}", "Semaine du {x}", "سيمانة {x}"],
  ["Ver semanas anteriores ({x} más)", "See earlier weeks ({x} more)", "Voir les semaines précédentes ({x} de plus)", "شوف السيمانات اللي قبل ({x} آخرين)"],
  ["Su mejor serie hoy: {x} × {x} · Tu mejor serie: {x} × {x}", "Their best set today: {x} × {x} · Your best set: {x} × {x}", "Sa meilleure série aujourd’hui : {x} × {x} · Ta meilleure série : {x} × {x}", "أحسن سيري ديالو اليوم: {x} × {x} · أحسن سيري ديالك: {x} × {x}"],
  ["💪 Tú vas un {x} % por delante", "💪 You’re {x}% ahead", "💪 Tu as {x} % d’avance", "💪 راك قدامو ب {x}%"],
  ["🎯 Te saca un {x} %: ¡a por él!", "🎯 They’re {x}% ahead: go get them!", "🎯 Il a {x} % d’avance : à toi de jouer !", "🎯 هو قدامك ب {x}%: سير لحقو!"],
  ["🏋️ {x} ejercicios", "🏋️ {x} exercises", "🏋️ {x} exercices", "🏋️ {x} تمارين"],
  ["🏆 {x} récord(s)", "🏆 {x} record(s)", "🏆 {x} record(s)", "🏆 {x} ريكورد"],
  ["Tu entreno · {x}", "Your workout · {x}", "Ta séance · {x}", "الحصة ديالك · {x}"],
  ["Añadir {x} serie a {x}", "Add {x} set to {x}", "Ajouter {x} série à {x}", "زيد {x} سيري ل {x}"],
  ["Se ha añadido {x} serie a {x} ({x}): ahora tiene {x}.", "{x} set was added to {x} ({x}): it now has {x}.", "{x} série a été ajoutée à {x} ({x}) : il en a maintenant {x}.", "تزادت {x} سيري ل {x} ({x}): دابا فيه {x}."],
  ["Completaste todas las series en {x}", "You completed every set in {x}", "Tu as terminé toutes les séries de {x}", "كمّلتي جميع السيريات ف {x}"],
  ["Rutina {x}", "{x} routine", "Programme {x}", "روتين {x}"],
  ["{x} reps", "{x} reps", "{x} reps", "{x} ريبات"],
  ["Es {x} kg menos de ayuda que tu mínimo ({x} kg).", "That’s {x} kg less assistance than your minimum ({x} kg).", "C’est {x} kg d’aide de moins que ton minimum ({x} kg).", "هادي {x} كيلو ديال المساعدة قل من الأدنى ديالك ({x} كيلو)."],
  ["Se añadirá exactamente {x} serie a {x} ({x}), que pasará de {x} a {x} series.", "Exactly {x} set will be added to {x} ({x}), going from {x} to {x} sets.", "Exactement {x} série sera ajoutée à {x} ({x}), qui passera de {x} à {x} séries.", "غادي تزاد بالضبط {x} سيري ل {x} ({x})، من {x} ل {x} سيريات."],
  ["Completaste todas las series en {x} reps dos sesiones seguidas. Puedes probar +{x} kg y volver a {x} reps.", "You completed every set at {x} reps two sessions in a row. You can try +{x} kg and go back to {x} reps.", "Tu as terminé toutes les séries à {x} reps deux séances d’affilée. Tu peux essayer +{x} kg et revenir à {x} rép.", "كمّلتي جميع السيريات ب {x} ريبات جوج حصص ورا بعضياتهم. تقدر تجرب +{x} كيلو وترجع ل {x} ريبات."],
  ["Completaste todas las series en {x} reps con esfuerzo controlado. Puedes probar +{x} kg y volver a {x} reps.", "You completed every set at {x} reps with controlled effort. You can try +{x} kg and go back to {x} reps.", "Tu as terminé toutes les séries à {x} reps avec un effort maîtrisé. Tu peux essayer +{x} kg et revenir à {x} rép.", "كمّلتي جميع السيريات ب {x} ريبات بمجهود مكونطرولي. تقدر تجرب +{x} كيلو وترجع ل {x} ريبات."],
  ["Solo se han comparado sesiones sin molestias, sin cambio de máquina, sin semana de fatiga y con un peso corporal parecido. Cambiar a {x} unas semanas suele ayudar.", "Only sessions without discomfort, without a machine change, without a fatigue week and with a similar body weight were compared. Switching to {x} for a few weeks usually helps.", "Seules les séances sans gêne, sans changement de machine, sans semaine de fatigue et avec un poids du corps proche ont été comparées. Passer à {x} quelques semaines aide souvent.", "تقارنو غير الحصص بلا وجع، بلا تبديل الماشينة، بلا سيمانة ديال العيا وبوزن جسم قريب. التبديل ل {x} شي سيمانات غالبا كيعاون."],
  ["(hace {x} día).", "({x} day ago).", "(il y a {x} jour).", "(هادي {x} نهار)."],
  ["(hace {x} días).", "({x} days ago).", "(il y a {x} jours).", "(هادي {x} أيام)."],
  ["(y {x} problema(s) más)", "(and {x} more problem(s))", "(et {x} autre(s) problème(s))", "(و{x} مشكل آخر)"],
  ["{x}RM estimada con {x}. Cámbiala en Ajustes.", "Estimated {x}RM with {x}. Change it in Settings.", "{x}RM estimé avec {x}. Change-le dans Réglages.", "{x}RM مقدّرة ب {x}. بدلها ف الإعدادات."],
  ["Actualizado {x}", "Updated {x}", "Mis à jour {x}", "محدّث {x}"],
  ["Equivalentes a {x}", "Equivalent to {x}", "Équivalents à {x}", "كيساوي {x}"],
  ["Frente a la última vez ({x})", "Compared with last time ({x})", "Par rapport à la dernière fois ({x})", "مقارنة مع المرة اللي فاتت ({x})"],
  ["La recuperación se comprueba con tu calendario: {x}. Cuentan también los músculos que trabajan como secundarios.", "Recovery is checked against your calendar: {x}. Muscles working as secondary also count.", "La récupération est vérifiée avec ton calendrier : {x}. Les muscles secondaires comptent aussi.", "الريكيبيراسيون كتتشاف على حساب الكاليندريي ديالك: {x}. العضلات اللي خدامين كثانويين حتى هوما كيتحسبو."],
  ["Nivel: {x}", "Level: {x}", "Niveau : {x}", "المستوى: {x}"],
  ["No se ha podido conectar con la nube ({x}). Inténtalo más tarde.", "Couldn’t connect to the cloud ({x}). Try again later.", "Impossible de se connecter au cloud ({x}). Réessaie plus tard.", "ما قدرناش نتاصلو بالسحابة ({x}). عاود من بعد."],
  ["Nota: {x}", "Note: {x}", "Note : {x}", "ملاحظة: {x}"],
  ["Recuerda: {x}. Para si notas dolor.", "Remember: {x}. Stop if you feel pain.", "Rappel : {x}. Arrête si tu as mal.", "تفكّر: {x}. وقف إلا حسيتي بوجع."],
  ["Se excluyen {x} ejercicio(s) que no puedes hacer o no hay en tu gimnasio.", "{x} exercise(s) you can’t do or that your gym doesn’t have are excluded.", "{x} exercice(s) que tu ne peux pas faire ou absents de ta salle sont exclus.", "كيتحيّدو {x} تمارين ما تقدرش دير ولا ما كاينينش ف الجيم ديالك."],
  ["Subir {x} kg sería un +{x} %. Primero suma repeticiones (hasta {x}) o usa un incremento menor si tu gimnasio lo tiene.", "Adding {x} kg would be +{x} %. First add reps (up to {x}) or use a smaller increment if your gym has it.", "Ajouter {x} kg ferait +{x} %. Ajoute d’abord des répétitions (jusqu’à {x}) ou utilise un incrément plus petit si ta salle en a.", "زيادة {x} كيلو غادي تكون +{x} %. اللول زيد الريبات (حتى ل {x}) ولا استعمل زيادة صغيرة إلا كانت ف الجيم ديالك."],
  ["Ya haces {x} reps en todas las series. Prueba +{x} kg. Es normal que al principio te salgan menos reps.", "You already do {x} reps in every set. Try +{x} kg. It’s normal to get fewer reps at first.", "Tu fais déjà {x} reps à toutes les séries. Essaie +{x} kg. C’est normal d’en faire moins au début.", "راك كتدير {x} ريبات ف كاع السيريات. جرّب +{x} كيلو. عادي ف الأول تجيك ريبات قل."],
  ["Tope según sesiones con el ejercicio: {x} → {x}, {x} → {x}, {x} → {x}, {x} o más → sin tope. Un grupo con un solo ejercicio distinto tiene tope de {x}.", "Cap by sessions with the exercise: {x} → {x}, {x} → {x}, {x} → {x}, {x} or more → no cap. A group with only one different exercise is capped at {x}.", "Plafond selon les séances avec l’exercice : {x} → {x}, {x} → {x}, {x} → {x}, {x} ou plus → sans plafond. Un groupe avec un seul exercice différent est plafonné à {x}.", "الحد على حساب الحصص بالتمرين: {x} ← {x}، {x} ← {x}، {x} ← {x}، {x} ولا كثر ← بلا حد. مجموعة فيها غير تمرين واحد مختلف كتوقف ف {x}."],
  ["Tus informes ({x})", "Your reports ({x})", "Tes rapports ({x})", "التبليغات ديالك ({x})"],
  ["Usar {x} kg", "Use {x} kg", "Utiliser {x} kg", "استعمل {x} كيلو"],
  ["guardado {x}", "saved {x}", "enregistré {x}", "تحفظ {x}"],
  ["meta: {x} {x}", "goal: {x} {x}", "objectif : {x} {x}", "الهدف: {x} {x}"],
  ["máx. {x} {x}", "max {x} {x}", "max {x} {x}", "ماكس {x} {x}"],
  ["{x} serie(s) en revisión.", "{x} set(s) under review.", "{x} série(s) en vérification.", "{x} سيري ف المراجعة."],
  ["· RPE {x}", "· RPE {x}", "· RPE {x}", "· RPE {x}"],
  ["· racha de {x} semanas 🔥", "· {x}-week streak 🔥", "· série de {x} semaines 🔥", "· سلسلة {x} سيمانات 🔥"],
  ["· {x} récord(s)", "· {x} record(s)", "· {x} record(s)", "· {x} ريكورد"],
  ["⚠ En revisión: {x}", "⚠ Under review: {x}", "⚠ En vérification : {x}", "⚠ ف المراجعة: {x}"],
  ["Tu rango global está limitado a {x} hasta completar {x} entrenos válidos (llevas {x}).", "Your overall rank is capped at {x} until you complete {x} valid workouts (you have {x}).", "Ton rang global est plafonné à {x} jusqu’à {x} séances valides (tu en as {x}).", "الرتبة العامة ديالك محدودة ف {x} حتى تكمّل {x} حصص صالحين (عندك {x})."],
  ["Te quedan {x} serie sin hacer. No contarán.", "You have {x} set left undone. It won’t count.", "Il te reste {x} série non faite. Elle ne comptera pas.", "باقية ليك {x} سيري ما درتيهاش. ما غاديش تتحسب."],
  ["Te falta {x} entreno esta semana para no perder tu racha.", "You need {x} more workout this week so you don’t lose your streak.", "Il te manque {x} séance cette semaine pour ne pas perdre ta série.", "خاصك {x} حصة أخرى هاد السيمانة باش ما تضيعش السلسلة ديالك."],
  ["Te faltan {x} entrenos esta semana para no perder tu racha.", "You need {x} more workouts this week so you don’t lose your streak.", "Il te manque {x} séances cette semaine pour ne pas perdre ta série.", "خاصك {x} حصص أخرى هاد السيمانة باش ما تضيعش السلسلة ديالك."],
  ["({x}). Se han cargado igualmente. Revisa tu perfil en Ajustes y exporta una copia.", "({x}). They were loaded anyway. Check your profile in Settings and export a backup.", "({x}). Elles ont été chargées quand même. Vérifie ton profil dans Réglages et exporte une sauvegarde.", "({x}). تحمّلو مع ذلك. شوف البروفيل ديالك ف الإعدادات وخرّج نسخة احتياطية."],
  ["+{x} en revisión", "+{x} under review", "+{x} en vérification", "+{x} ف المراجعة"],
  ["Invitación de @{x}", "Invitation from @{x}", "Invitation de @{x}", "دعوة من @{x}"],
  ["Crea tu perfil y una cuenta en la nube (Ajustes → ☁️ Cuenta). Después, en Social → Amigos, escribe su usuario: @{x}", "Create your profile and a cloud account (Settings → ☁️ Account). Then, in Social → Friends, type their username: @{x}", "Crée ton profil et un compte cloud (Réglages → ☁️ Compte). Ensuite, dans Social → Amis, écris son nom d’utilisateur : @{x}", "دير البروفيل ديالك وكونط ف السحابة (الإعدادات ← ☁️ الكونط). ومن بعد، ف Social ← الصحاب، كتب السمية ديالو: @{x}"],
  ["¡Añádeme como amigo en Apix Gym! Mi usuario es @{x}. Abre el enlace:", "Add me as a friend on Apix Gym! My username is @{x}. Open the link:", "Ajoute-moi comme ami sur Apix Gym ! Mon nom d’utilisateur est @{x}. Ouvre le lien :", "زيدني كصاحب ف Apix Gym! السمية ديالي @{x}. حلّ اللينك:"],
  ["Solicitudes recibidas ({x})", "Requests received ({x})", "Demandes reçues ({x})", "طلبات وصلاتك ({x})"],
  // ---- Mensajes de Apix (mascota.js) ----
  ["{x} días parado…", "{x} days without moving…", "{x} jours à l’arrêt…", "{x} أيام بلا حركة…"],
  ["Llevas {x} días sin entrenar y hoy te toca.", "It’s been {x} days without training and today’s the day.", "Ça fait {x} jours sans entraînement et aujourd’hui c’est ton tour.", "هادي {x} أيام بلا تمرين واليوم نهارك."],
  ["{x} días parado… ¡Me oxido de verlo!", "{x} days without moving… I’m getting rusty just watching!", "{x} jours à l’arrêt… Je rouille rien qu’à te regarder !", "{x} أيام بلا حركة… كنصدا غير وانا كنشوف!"],
  ["Las ganas van y vienen; la disciplina se queda.", "Motivation comes and goes; discipline stays.", "La motivation va et vient ; la discipline reste.", "الخاطر كيجي وكيمشي؛ الانضباط كيبقى."],
  ["¡¿Cómo que has perdido la racha?! {x} semanas seguidas… Esta semana la recuperamos, ¿vale?", "What do you mean you lost your streak?! {x} weeks in a row… We’ll get it back this week, okay?", "Comment ça, tu as perdu ta série ?! {x} semaines d’affilée… On la récupère cette semaine, d’accord ?", "كيفاش ضيّعتي السلسلة؟! {x} سيمانات ورا بعضياتهم… هاد السيمانة نرجعوها، واخا؟"],
  ["Grrr… {x} semanas de racha a la basura. Venga, levanta y empezamos otra hoy.", "Grrr… a {x}-week streak in the bin. Come on, get up and let’s start another one today.", "Grrr… {x} semaines de série à la poubelle. Allez, lève-toi et on en commence une autre aujourd’hui.", "غررر… سلسلة ديال {x} سيمانات ف الزبل. يالله، نوض ونبداو وحدة أخرى اليوم."],
  ["¡{x} en {x}! Eso antes no lo levantabas. ¡Estoy orgulloso!", "{x} on {x}! You couldn’t lift that before. I’m proud!", "{x} en {x} ! Avant, tu ne soulevais pas ça. Je suis fier !", "{x} ف {x}! هادشي ما كنتيش كترفعو قبل. فرحان بيك!"],
  ["¡Nuevo récord en {x}: {x}! El trabajo de estas semanas se nota.", "New record in {x}: {x}! These weeks of work are showing.", "Nouveau record en {x} : {x} ! Le travail de ces semaines se voit.", "ريكورد جديد ف {x}: {x}! الخدمة ديال هاد السيمانات كتبان."],
  ["Te faltan {x} {x} para tu reto «{x}» y quedan {x} días.", "You need {x} more {x} for your challenge “{x}” and there are {x} days left.", "Il te manque {x} {x} pour ton défi « {x} » et il reste {x} jours.", "خاصك {x} {x} آخرين للتحدي ديالك “{x}” وباقيين {x} أيام."],
  ["Tu reto «{x}» te espera: faltan {x} {x}. ¡No lo sueltes ahora!", "Your challenge “{x}” is waiting: {x} {x} to go. Don’t let go now!", "Ton défi « {x} » t’attend : il manque {x} {x}. Ne lâche pas maintenant !", "التحدي ديالك “{x}” كيتسناك: باقي {x} {x}. ما تطلقش دابا!"],
  ["¡Último día para tu reto «{x}»! Te faltan {x} {x}. Hoy es el día.", "Last day for your challenge “{x}”! You need {x} more {x}. Today’s the day.", "Dernier jour pour ton défi « {x} » ! Il te manque {x} {x}. C’est aujourd’hui.", "آخر نهار للتحدي ديالك “{x}”! خاصك {x} {x} آخرين. اليوم هو النهار."],
  ["¡Reto «{x}» conseguido! Sabía que podías. ¿Te pones otro más difícil?", "Challenge “{x}” achieved! I knew you could. Fancy a harder one?", "Défi « {x} » réussi ! Je savais que tu pouvais. Tu en prends un plus difficile ?", "التحدي “{x}” تكمّل! كنت عارف بلي تقدر. واش بغيتي واحد صعيب كثر؟"],
  ["¡Descanso terminado! A por ella.", "Rest over! Go get it.", "Repos terminé ! À toi de jouer.", "الراحة سالات! يالله."],
  // ---- Mensajes nuevos de Apix (nombre, día que toca, hora, momentos especiales, carácter chulo) ----
  ["¿Vamos, {x}? Hoy es un buen día para entrenar.", "Shall we, {x}? Today's a good day to train.", "On y va, {x} ? C'est un bon jour pour s'entraîner.", "يالله، {x}؟ اليوم نهار مزيان للتمرين."],
  ["Hoy toca {x}. Empiezas con {x}: ¿le ganas a la última vez?", "Today is {x}. You start with {x}: can you beat last time?", "Aujourd'hui c'est {x}. Tu commences par {x} : tu bats la dernière fois ?", "اليوم عندك {x}. غادي تبدا ب {x}: واش تغلب المرة اللي فاتت؟"],
  ["{x}, hoy toca {x}. ¡Vamos a por ello!", "{x}, today is {x}. Let's go for it!", "{x}, aujourd'hui c'est {x}. On y va !", "{x}، اليوم عندك {x}. يالله نديروها!"],
  ["Día de {x}. Calienta bien y empieza con {x}.", "{x} day. Warm up well and start with {x}.", "Jour {x}. Échauffe-toi bien et commence par {x}.", "نهار {x}. سخّن مزيان وبدا ب {x}."],
  ["Hoy te espera {x}. Una repetición más que la última vez ya es ganar.", "{x} is waiting for you today. One more rep than last time is already a win.", "{x} t'attend aujourd'hui. Une répétition de plus que la dernière fois, c'est déjà gagner.", "اليوم كيتسناك {x}. ريب وحدة كثر من المرة اللي فاتت راه ربح."],
  ["Toca {x}. Yo llevo la cuenta, tú pon las ganas. 💪", "It's {x} time. I'll keep count, you bring the energy. 💪", "C'est {x}. Je compte, toi tu mets l'envie. 💪", "عندك {x}. أنا نحسب، وانت دير الخاطر. 💪"],
  ["Madrugando, ¿eh? Así me gusta. Hoy toca entrenar.", "Up early, huh? That's what I like. Today's a training day.", "Debout tôt, hein ? J'aime ça. Aujourd'hui, entraînement.", "فايق بكري، هاه؟ هكا بغيتك. اليوم عندك التمرين."],
  ["Buenos días, {x}. Hoy toca entrenar: desayuna bien.", "Good morning, {x}. Training day today: have a good breakfast.", "Bonjour, {x}. Aujourd'hui c'est entraînement : prends un bon petit-déj.", "صباح الخير، {x}. اليوم عندك التمرين: فطر مزيان."],
  ["Hoy toca entrenar. Piensa a qué hora vas y no lo dejes para luego.", "Training day today. Decide what time you'll go and don't leave it for later.", "Aujourd'hui c'est entraînement. Choisis l'heure et ne remets pas à plus tard.", "اليوم عندك التمرين. شوف شمن ساعة غادي تمشي وما تخليهش لمن بعد."],
  ["Aún estás a tiempo de un entreno rápido. ¿{x} minutos?", "There's still time for a quick workout. {x} minutes?", "Tu as encore le temps pour une séance rapide. {x} minutes ?", "مازال عندك الوقت لحصة زربانة. {x} دقيقة؟"],
  ["{x}, se acaba el día y hoy tocaba entrenar. ¿Uno rapidito?", "{x}, the day's ending and today was a training day. How about a quick workout?", "{x}, la journée se termine et c'était jour d'entraînement. Une petite séance rapide ?", "{x}، النهار غادي يسالي واليوم كان عندك التمرين. شي حصة زربانة؟"],
  ["Un entreno corto vale más que ninguno. ¡Todavía da tiempo!", "A short workout beats no workout. There's still time!", "Une séance courte vaut mieux que rien. Il est encore temps !", "حصة قصيرة حسن من والو. مازال الوقت!"],
  ["Llevas {x} días sin entrenar. Hoy es buen día para volver.", "It's been {x} days without training. Today's a good day to come back.", "Ça fait {x} jours sans entraînement. C'est un bon jour pour reprendre.", "هادي {x} أيام بلا تمرين. اليوم نهار مزيان باش ترجع."],
  ["{x} días sin pesas… Empieza suave, pero empieza.", "{x} days without weights… Start easy, but start.", "{x} jours sans poids… Commence doucement, mais commence.", "{x} أيام بلا حديد… بدا بشوية، ولكن بدا."],
  ["{x} semanas de racha y se acabó. Estoy enfadado, pero se me pasa si entrenas hoy. 😤", "A {x}-week streak, and it's over. I'm angry, but I'll get over it if you train today. 😤", "{x} semaines de série et c'est fini. Je suis fâché, mais ça passe si tu t'entraînes aujourd'hui. 😤", "{x} سيمانات ديال السلسلة وسالات. أنا مقلق، ولكن كتدوز ليا إلا تمرنتي اليوم. 😤"],
  ["Adiós a {x} semanas de racha. Lo bueno: la siguiente empieza en cuanto entrenes.", "Goodbye to a {x}-week streak. The good news: the next one starts as soon as you train.", "Adieu à {x} semaines de série. Le bon côté : la suivante commence dès que tu t'entraînes.", "بسلامة على {x} سيمانات ديال السلسلة. الزوين: الجاية كتبدا غير تتمرن."],
  ["¡{x}, récord en {x}! {x}. Esto hay que celebrarlo.", "{x}, a record in {x}! {x}. This calls for a celebration.", "{x}, record en {x} ! {x}. Ça se fête.", "{x}، ريكورد ف {x}! {x}. هادي خاصنا نحتافلو بيها."],
  ["{x} en {x}… ¡Eso es un récord! Hoy has superado a tu yo de ayer.", "{x} on {x}… That's a record! Today you beat yesterday's you.", "{x} en {x}… C'est un record ! Aujourd'hui tu as battu le toi d'hier.", "{x} ف {x}… هادا ريكورد! اليوم غلبتي راسك ديال البارح."],
  ["¡Récord en {x}: {x}! Ahora come bien, que te lo has ganado.", "Record in {x}: {x}! Now eat well, you've earned it.", "Record en {x} : {x} ! Maintenant mange bien, tu l'as mérité.", "ريكورد! {x} ب {x}. دابا كول مزيان، راك تستاهل."],
  ["Cardio hecho, {x}. El corazón también se entrena.", "Cardio done, {x}. Your heart needs training too.", "Cardio fait, {x}. Le cœur aussi s'entraîne.", "الكارديو سالا، {x}. حتى القلب كيتدرب."],
  ["Solo te falta 1 para tu reto «{x}». ¡Ya casi lo tienes!", "Only 1 to go for your challenge “{x}”. You've nearly got it!", "Plus qu'un pour ton défi « {x} ». Tu y es presque !", "باقي ليك غير 1 للتحدي ديالك «{x}». قريب توصل!"],
  ["¡Último día para tu reto «{x}»! Solo te falta 1.", "Last day for your challenge “{x}”! Only 1 to go.", "Dernier jour pour ton défi « {x} » ! Plus qu'un.", "آخر نهار للتحدي ديالك «{x}»! باقي ليك غير 1."],
  ["Entreno hecho, {x}. La próxima, todas las series y me pongo amarillo.", "Workout done, {x}. Next time, every set and I'll turn yellow.", "Séance faite, {x}. La prochaine fois, toutes les séries et je deviens jaune.", "الحصة تدارت، {x}. المرة الجاية، كاع السيريات ونولي صفر."],
  ["Has venido, que es lo más difícil. La próxima vez, a por todas las series.", "You showed up, which is the hardest part. Next time, go for every set.", "Tu es venu, c'est le plus dur. La prochaine fois, toutes les séries.", "جيتي، وهادي هي الصعيبة. المرة الجاية، كاع السيريات."],
  ["¡Entreno completo, {x}! Así se hace.", "Full workout, {x}! That's how it's done.", "Séance complète, {x} ! C'est comme ça qu'on fait.", "حصة كاملة، {x}! هكا كيدار."],
  ["Todo hecho, sin dejar ni una serie. Por eso estoy amarillo. 💛", "All done, not a single set skipped. That's why I'm yellow. 💛", "Tout est fait, sans oublier une série. C'est pour ça que je suis jaune. 💛", "كلشي تدار، بلا ما تخلي حتى سيرية. على داكشي أنا صفر. 💛"],
  ["Entreno completo. Hoy ya has ganado: ahora a descansar.", "Full workout. You've already won today: now rest.", "Séance complète. Tu as déjà gagné aujourd'hui : maintenant, repos.", "حصة كاملة. اليوم راك ربحتي: دابا ريّح."],
  ["Te faltan {x} entrenos esta semana para salvar la racha. El de hoy es uno. ¡Vamos!", "You need {x} more workouts this week to save the streak. Today's counts as one. Let's go!", "Il te manque {x} séances cette semaine pour sauver la série. Celle d'aujourd'hui en est une. Allez !", "خاصك {x} حصص هاد السيمانة باش تنقذ السلسلة. ديال اليوم وحدة منهم. يالله!"],
  ["La racha pide {x} entrenos más esta semana. Hoy toca, ¿empezamos?", "The streak needs {x} more workouts this week. Today's a training day, shall we start?", "La série demande {x} séances de plus cette semaine. C'est aujourd'hui, on commence ?", "السلسلة باغية {x} حصص أخرى هاد السيمانة. اليوم عندك، نبداو؟"],
  ["Solo te falta un entreno para salvar la racha de la semana. ¡Que sea hoy!", "Just one more workout to save this week's streak. Make it today!", "Il ne te manque qu'une séance pour sauver la série de la semaine. Que ce soit aujourd'hui !", "غير حصة وحدة باقية باش تنقذ السلسلة ديال السيمانة. خليها تكون اليوم!"],
  ["Un entreno más y la racha está a salvo. ¡A por él!", "One more workout and the streak is safe. Go get it!", "Une séance de plus et la série est sauvée. Vas-y !", "حصة وحدة أخرى والسلسلة مضمونة. يالله عليها!"],
  ["Hoy toca descanso, pero ojo: te faltan {x} entrenos esta semana para la racha.", "Rest day today, but careful: you need {x} more workouts this week for the streak.", "Repos aujourd'hui, mais attention : il te manque {x} séances cette semaine pour la série.", "اليوم راحة، ولكن رد البال: خاصك {x} حصص هاد السيمانة للسلسلة."],
  ["Hoy descansas, pero recuerda: falta un entreno esta semana para la racha.", "You rest today, but remember: one workout left this week for the streak.", "Tu te reposes aujourd'hui, mais rappelle-toi : il manque une séance cette semaine pour la série.", "اليوم كتريّح، ولكن عقل: باقية حصة وحدة هاد السيمانة للسلسلة."],
  ["Hoy descansas, {x}. Estira un poco y bebe agua. 💧", "You rest today, {x}. Stretch a bit and drink water. 💧", "Repos aujourd'hui, {x}. Étire-toi un peu et bois de l'eau. 💧", "اليوم كتريّح، {x}. مدّد شوية وشرب الما. 💧"],
  ["Día libre. Duerme bien esta noche: ahí es donde creces.", "Day off. Sleep well tonight: that's when you grow.", "Jour libre. Dors bien cette nuit : c'est là que tu grandis.", "نهار حر. نعس مزيان هاد الليلة: تما فين كتكبر."],
  // Apix Entrenador (Apix Pro)
  ["Hoy toca entrenar. Calienta 5 minutos y empieza por el ejercicio más pesado.", "Training day. Warm up for 5 minutes and start with the heaviest exercise.", "Jour d'entraînement. Échauffe-toi 5 minutes et commence par l'exercice le plus lourd.", "اليوم فيه التمرين. سخن 5 دقايق وبدا بالتمرين الأثقل."],
  ["Sesión de hoy: técnica limpia y una repetición más que la última vez.", "Today's session: clean technique and one more rep than last time.", "Séance du jour : technique propre et une répétition de plus que la dernière fois.", "حصة اليوم: تقنية نقية وريب وحدة كثر من المرة اللي فاتت."],
  ["Hoy se entrena. Descansa entre 1,5 y 3 minutos en los ejercicios grandes.", "Training today. Rest 1.5 to 3 minutes on the big exercises.", "On s'entraîne aujourd'hui. Repose-toi entre 1,5 et 3 minutes sur les gros exercices.", "اليوم كنتمرنو. ريّح بين دقيقة ونص و3 دقايق ف التمارين الكبار."],
  ["Objetivo de hoy: terminar todas las series sintiendo que podrías hacer 1 o 2 repeticiones más.", "Today's goal: finish every set feeling you could do 1 or 2 more reps.", "Objectif du jour : finir toutes les séries en sentant que tu pourrais faire 1 ou 2 répétitions de plus.", "الهدف ديال اليوم: كمل السيريات كاملين وأنت حاس بلي تقدر تزيد 1 ولا 2 تكرارات."],
  ["Hoy toca {x}. Empieza por {x} y apunta cada serie.", "Today is {x}. Start with {x} and log every set.", "Aujourd'hui c'est {x}. Commence par {x} et note chaque série.", "اليوم عندك {x}. بدا ب {x} وسجل كل سيري."],
  ["Plan de hoy: {x}. Primer ejercicio: {x}. Calienta con 2 series ligeras.", "Today's plan: {x}. First exercise: {x}. Warm up with 2 light sets.", "Plan du jour : {x}. Premier exercice : {x}. Échauffe-toi avec 2 séries légères.", "برنامج اليوم: {x}. أول تمرين: {x}. سخن ب 2 سيريات خفاف."],
  ["Lunes, {x}: la semana se gana hoy. Empieza por el ejercicio más pesado.", "Monday, {x}: the week is won today. Start with the heaviest exercise.", "Lundi, {x} : la semaine se gagne aujourd'hui. Commence par l'exercice le plus lourd.", "الثنين، {x}: السيمانة كتربح اليوم. بدا بالتمرين الأثقل."],
  ["Semana nueva. Objetivo: cumplir todos los días de tu calendario.", "New week. Goal: hit every day on your calendar.", "Nouvelle semaine. Objectif : respecter tous les jours de ton calendrier.", "سيمانة جديدة. الهدف: تكمل جميع النهارات ديال الكاليندري ديالك."],
  ["Sin entreno programado hoy. Si te apetece, 20 minutos de cardio suave.", "No session planned today. If you feel like it, 20 minutes of easy cardio.", "Pas de séance prévue aujourd'hui. Si tu veux, 20 minutes de cardio léger.", "ما كايناش حصة اليوم. إلا بغيتي، 20 دقيقة ديال الكارديو الخفيف."],
  ["Hoy no hay sesión. Revisa tu progreso y prepara la próxima.", "No session today. Check your progress and get ready for the next one.", "Pas de séance aujourd'hui. Regarde tes progrès et prépare la prochaine.", "اليوم ما كاينش التمرين. شوف التقدم ديالك ووجد للتمرين الجاي."],
  ["Sesión registrada, pero dejaste series sin hacer. La próxima vez, completa el plan.", "Session logged, but you skipped some sets. Next time, finish the plan.", "Séance enregistrée, mais tu as sauté des séries. La prochaine fois, termine le plan.", "الحصة تسجلات، ولكن خليتي سيريات ما درتيهمش. المرة الجاية، كمل البرنامج."],
  ["Bien por ir. La próxima vez, termina todas las series antes de subir peso.", "Good that you went. Next time, finish every set before adding weight.", "Bien d'y être allé. La prochaine fois, termine toutes les séries avant d'ajouter du poids.", "مزيان حيت مشيتي. المرة الجاية، كمل جميع السيريات قبل ما تزيد الوزن."],
  ["Sesión completa. Ahora proteína y 7–9 horas de sueño: así se recupera el músculo.", "Session complete. Now protein and 7–9 hours of sleep: that's how muscle recovers.", "Séance complète. Maintenant protéines et 7–9 heures de sommeil : c'est comme ça que le muscle récupère.", "الحصة كاملة. دابا بروتين و7–9 سوايع ديال النعاس: هكا كيريّح العضل."],
  ["Todas las series hechas. Mañana descansa ese grupo muscular.", "Every set done. Rest that muscle group tomorrow.", "Toutes les séries faites. Demain, repose ce groupe musculaire.", "جميع السيريات تدارو. غدا ريّح هاد المجموعة العضلية."],
  ["Plan cumplido. Si llegaste al máximo de reps, la próxima vez toca subir peso.", "Plan done. If you hit the top of your rep range, add weight next time.", "Plan réussi. Si tu as atteint le maximum de reps, la prochaine fois, ajoute du poids.", "البرنامج تكمّل. إلا وصلتي للحد الأقصى ديال الريبات، المرة الجاية زيد الوزن."],
  ["Descanso. Duerme 8 horas y toma unos 1,6–2 g de proteína por kilo de peso.", "Rest day. Sleep 8 hours and get about 1.6–2 g of protein per kg of body weight.", "Repos. Dors 8 heures et prends environ 1,6–2 g de protéines par kilo de poids.", "راحة. نعس 8 سوايع وخود تقريبا 1,6–2 غ ديال البروتين لكل كيلو من الوزن."],
  ["Hoy no se entrena: el músculo crece durante el descanso.", "No training today: muscle grows while you rest.", "Pas d'entraînement aujourd'hui : le muscle grandit pendant le repos.", "اليوم ما كاينش تمرين: العضل كيكبر ف الراحة."],
  ["Día libre. 10 minutos de estiramientos suaves ayudan a recuperar.", "Day off. 10 minutes of gentle stretching helps you recover.", "Jour libre. 10 minutes d'étirements doux aident à récupérer.", "نهار حر. 10 دقايق ديال التمديد الخفيف كتعاون ف الريكوبيراسيون."],
  ["Descanso programado. Mañana rendirás más si hoy duermes bien.", "Planned rest. You'll perform better tomorrow if you sleep well tonight.", "Repos prévu. Demain, tu seras plus en forme si tu dors bien cette nuit.", "راحة مبرمجة. غدا غادي تعطي كثر إلا نعستي مزيان اليوم."],
  ["Hoy toca {x}. Primera vez en {x}: empieza con {x} kg y técnica limpia.", "Today is {x}. First time doing {x}: start with {x} kg and clean technique.", "Aujourd'hui c'est {x}. Première fois en {x} : commence avec {x} kg et une technique propre.", "اليوم عندك {x}. أول مرة ف {x}: بدا ب {x} كيلو وتقنية نقية."],
  ["Hoy toca {x}. Objetivo en {x}: {x} kg × {x}. La última vez completaste todo: toca subir.", "Today is {x}. Target for {x}: {x} kg × {x}. Last time you completed everything: time to go up.", "Aujourd'hui c'est {x}. Objectif en {x} : {x} kg × {x}. La dernière fois tu as tout réussi : on monte.", "اليوم عندك {x}. الهدف ف {x}: {x} كيلو × {x}. المرة اللي فاتت كملتي كلشي: وقت الزيادة."],
  ["Hoy toca {x}. En {x}, mantén {x} kg y busca {x} reps en cada serie.", "Today is {x}. In {x}, stay at {x} kg and aim for {x} reps every set.", "Aujourd'hui c'est {x}. En {x}, garde {x} kg et vise {x} reps à chaque série.", "اليوم عندك {x}. ف {x}، خلي {x} كيلو وقلب على {x} ريبات ف كل سيري."],
  ["Hoy toca {x}. En {x}, baja a {x} kg y vuelve a progresar desde ahí.", "Today is {x}. In {x}, drop to {x} kg and build back up from there.", "Aujourd'hui c'est {x}. En {x}, descends à {x} kg et recommence à progresser à partir de là.", "اليوم عندك {x}. ف {x}، نقص ل {x} كيلو وعاود تتقدم من تما."],
  ["Hoy toca {x}. En {x}, busca {x} reps en cada serie con buena técnica.", "Today is {x}. In {x}, aim for {x} reps every set with good technique.", "Aujourd'hui c'est {x}. En {x}, vise {x} reps à chaque série avec une bonne technique.", "اليوم عندك {x}. ف {x}، قلب على {x} ريبات ف كل سيري بتقنية مزيانة."],
  ["Hoy toca {x}. En {x}, usa {x} kg de ayuda y busca {x} reps.", "Today is {x}. In {x}, use {x} kg of assistance and aim for {x} reps.", "Aujourd'hui c'est {x}. En {x}, utilise {x} kg d'aide et vise {x} reps.", "اليوم عندك {x}. ف {x}، استعمل {x} كيلو ديال المساعدة وقلب على {x} ريبات."],
  ["Llevas 3 sesiones sin mejorar en {x}. Prueba 1 serie más o descansa 3 minutos entre series.", "3 sessions without improving in {x}. Try 1 more set or rest 3 minutes between sets.", "3 séances sans progrès en {x}. Essaie 1 série de plus ou repose-toi 3 minutes entre les séries.", "3 حصص بلا ما تتحسن ف {x}. جرب سيري زايدة ولا ريّح 3 دقايق بين السيريات."],
  ["Objetivo de hoy: {x} kg × {x}–{x} reps.", "Today's target: {x} kg × {x}–{x} reps.", "Objectif du jour : {x} kg × {x}–{x} reps.", "هدف اليوم: {x} كيلو × {x}–{x} ريبات."],
  ["Objetivo: {x}–{x} reps por serie con buena técnica.", "Target: {x}–{x} reps per set with good technique.", "Objectif : {x}–{x} reps par série avec une bonne technique.", "الهدف: {x}–{x} ريبات ف كل سيري بتقنية مزيانة."],
  ["Serie {x}: {x} kg × {x}. Dentro del objetivo ({x}–{x}).", "Set {x}: {x} kg × {x}. Within target ({x}–{x}).", "Série {x} : {x} kg × {x}. Dans l'objectif ({x}–{x}).", "السيري {x}: {x} كيلو × {x}. داخل الهدف ({x}–{x})."],
  ["Serie {x}: {x} reps, el máximo. Si completas todas así, la próxima vez sube peso.", "Set {x}: {x} reps, the top of the range. If you complete them all like this, add weight next time.", "Série {x} : {x} reps, le maximum. Si tu les réussis toutes ainsi, ajoute du poids la prochaine fois.", "السيري {x}: {x} ريبات، الحد الأقصى. إلا كملتيهم كاملين هكا، المرة الجاية زيد الوزن."],
  ["Serie {x}: {x} reps, por debajo de {x}. Descansa bien antes de la siguiente.", "Set {x}: {x} reps, below {x}. Rest well before the next one.", "Série {x} : {x} reps, en dessous de {x}. Repose-toi bien avant la suivante.", "السيري {x}: {x} ريبات، تحت {x}. ريّح مزيان قبل اللي جاية."],
  ["Ejercicio terminado. Volumen: {x} kg en {x} series.", "Exercise done. Volume: {x} kg over {x} sets.", "Exercice terminé. Volume : {x} kg en {x} séries.", "التمرين سالا. الحجم: {x} كيلو ف {x} سيريات."],
  ["Récord personal", "Personal record", "Record personnel", "ريكورد شخصي"],
  ["{x} kg × {x}. 1RM estimado: {x} kg.", "{x} kg × {x}. Estimated 1RM: {x} kg.", "{x} kg × {x}. 1RM estimé : {x} kg.", "{x} كيلو × {x}. 1RM المقدّر: {x} كيلو."],
  ["{x}. 1RM estimado: {x} kg.", "{x}. Estimated 1RM: {x} kg.", "{x}. 1RM estimé : {x} kg.", "{x}. 1RM المقدّر: {x} كيلو."],
  ["Descanso terminado. Respira y concéntrate en la técnica.", "Rest over. Breathe and focus on your technique.", "Repos terminé. Respire et concentre-toi sur la technique.", "الراحة سالات. تنفس وركز على التقنية."],
  ["Entreno registrado. Ahora proteína y descanso.", "Workout logged. Now protein and rest.", "Séance enregistrée. Maintenant protéines et repos.", "الحصة تسجلات. دابا بروتين وراحة."],
  ["Plan cumplido: {x} series y {x} kg de volumen total.", "Plan done: {x} sets and {x} kg total volume.", "Plan réussi : {x} séries et {x} kg de volume total.", "البرنامج تكمّل: {x} سيريات و{x} كيلو ديال الحجم الكلي."],
  ["{x} series y {x} kg de volumen. La próxima vez, completa todas las series del plan.", "{x} sets and {x} kg of volume. Next time, complete every set in the plan.", "{x} séries et {x} kg de volume. La prochaine fois, termine toutes les séries du plan.", "{x} سيريات و{x} كيلو ديال الحجم. المرة الجاية، كمل جميع السيريات ديال البرنامج."],
  ["Bueno, eso cuenta. Supongo.", "Well, that counts. I guess.", "Bon, ça compte. Je suppose.", "مزيان، هادي كتحسب. على ما كنظن."],
  ["¿Eso era todo? Venga, otra.", "Was that it? Come on, another one.", "C'était tout ? Allez, une autre.", "هادشي كامل؟ يالله، وحدة أخرى."],
  ["Ni tan mal… para ser tú. 😏", "Not bad… for you. 😏", "Pas mal… pour toi. 😏", "ماشي خايبة… بالنسبة ليك. 😏"],
  ["Serie hecha. No te acostumbres a los aplausos.", "Set done. Don't get used to the applause.", "Série faite. Ne t'habitue pas aux applaudissements.", "السيري تدارت. ما تولفش التصفيق."],
  ["Mira tú, sí que sabes levantar cosas.", "Look at that, you can actually lift things.", "Regarde-moi ça, tu sais vraiment soulever des trucs.", "شوف شوف، كتعرف ترفع الحوايج بصح."],
  ["¿RÉCORD? Vale, vale… lo reconozco: hoy estás fino. 🏆", "A RECORD? Okay, okay… I admit it: you're on fire today. 🏆", "UN RECORD ? D'accord, d'accord… je l'avoue : t'es en forme aujourd'hui. 🏆", "ريكورد؟ واخا واخا… كنعترف: اليوم راك مزيان. 🏆"],
  ["Uno menos. Los demás no se van a hacer solos.", "One down. The rest won't do themselves.", "Un de moins. Les autres ne vont pas se faire tout seuls.", "واحد سالا. الباقيين ما غاديش يتدارو بوحدهم."],
  ["Se acabó el descanso. El banco te echa de menos.", "Rest's over. The bench misses you.", "Fini le repos. Le banc s'ennuie de toi.", "الراحة سالات. البانك توحشك."],
  ["Entreno hecho. Hoy te has ganado el sofá… un rato.", "Workout done. You've earned the sofa today… for a bit.", "Séance faite. Tu as mérité le canapé aujourd'hui… un moment.", "الحصة سالات. اليوم ربحتي الكنبة… شوية."],
  ["Último ejercicio. No me hagas pasar vergüenza.", "Last exercise. Don't embarrass me.", "Dernier exercice. Ne me fais pas honte.", "آخر تمرين. ما تحشمنيش."],
  // Más frases de Apix (para que no se repitan)
  ["La racha está en peligro: con un entreno más, la salvas.", "Your streak is at risk: one more workout saves it.", "Ta série est en danger : une séance de plus et tu la sauves.", "السلسلة ف خطر: تمرين واحد آخر وتعتقها."],
  ["Un solo entreno te separa de otra semana de racha. 🔥", "Just one workout between you and another streak week. 🔥", "Une seule séance te sépare d'une nouvelle semaine de série. 🔥", "حصة وحدة بينك وبين سيمانة أخرى ف السلسلة. 🔥"],
  ["La racha necesita {x} entrenos más. Cada uno cuenta, empezando por hoy.", "Your streak needs {x} more workouts. Every one counts, starting today.", "La série a besoin de {x} séances de plus. Chacune compte, à commencer par aujourd'hui.", "السلسلة محتاجة {x} حصص زايدين. كل وحدة كتحسب، بداية من اليوم."],
  ["Descansa hoy, pero ojo: quedan {x} entrenos esta semana para la racha.", "Rest today, but careful: {x} workouts left this week for your streak.", "Repose-toi aujourd'hui, mais attention : il reste {x} séances cette semaine pour la série.", "ريّح اليوم، ولكن ردّ البال: باقي {x} حصص هاد السيمانة للسلسلة."],
  ["Hoy descansas. Solo queda 1 entreno esta semana para mantener la racha.", "Rest day. Just 1 workout left this week to keep your streak.", "Repos aujourd'hui. Il ne reste qu'1 séance cette semaine pour garder la série.", "اليوم راحة. باقية غير حصة وحدة هاد السيمانة باش تحافظ على السلسلة."],
  ["Domingo y quedan {x} entrenos para la racha. ¿Salvamos lo que se pueda?", "Sunday and {x} workouts left for your streak. Shall we save what we can?", "Dimanche et il reste {x} séances pour la série. On sauve ce qu'on peut ?", "الحد وباقي {x} حصص للسلسلة. نسلكو اللي نقدرو؟"],
  ["Último día y falta 1 entreno. 20 minutos y la racha sigue viva.", "Last day and 1 workout left. 20 minutes and your streak lives on.", "Dernier jour et il manque 1 séance. 20 minutes et la série continue.", "آخر نهار وباقية حصة وحدة. 20 دقيقة والسلسلة تبقى حية."],
  ["Semana nueva, {x}. Si empiezas el lunes, el resto de la semana es más fácil.", "New week, {x}. If you start on Monday, the rest of the week is easier.", "Nouvelle semaine, {x}. Si tu commences le lundi, le reste de la semaine est plus facile.", "سيمانة جديدة، {x}. إلا بديتي نهار الاثنين، السيمانة كاملة كتولي ساهلة."],
  ["Lunes: el que entrena hoy tiene media semana ganada.", "Monday: whoever trains today has half the week won.", "Lundi : celui qui s'entraîne aujourd'hui a gagné la moitié de la semaine.", "الثنين: اللي تمرن اليوم ربح نص السيمانة."],
  ["Empieza la semana. Hoy toca demostrar que el finde no te ha ablandado.", "The week begins. Time to prove the weekend didn't make you soft.", "La semaine commence. Montre que le week-end ne t'a pas ramolli.", "السيمانة بدات. اليوم بيّن بلي الويكاند ما رخّاكش."],
  ["Nuevo lunes, nuevos récords por romper. ¿Vamos?", "New Monday, new records to break. Shall we?", "Nouveau lundi, nouveaux records à battre. On y va ?", "ثنين جديد، ريكوردات جداد باش تكسّرهم. يالله؟"],
  ["Viernes: último esfuerzo y el finde es tuyo.", "Friday: one last push and the weekend is yours.", "Vendredi : dernier effort et le week-end est à toi.", "الجمعة: آخر مجهود والويكاند ديالك."],
  ["Cierra la semana entrenando y disfruta el descanso sin culpa.", "Close the week with a workout and enjoy your rest guilt-free.", "Termine la semaine en t'entraînant et profite du repos sans culpabiliser.", "سد السيمانة بالتمرين وتهنى ف الراحة بلا ما تحس بالذنب."],
  ["Último entreno de la semana, {x}. Que sea de los buenos.", "Last workout of the week, {x}. Make it a good one.", "Dernière séance de la semaine, {x}. Qu'elle soit bonne.", "آخر حصة ف السيمانة، {x}. خليها تكون مزيانة."],
  ["Viernes de entreno: el mejor plan antes del fin de semana.", "Training Friday: the best plan before the weekend.", "Vendredi d'entraînement : le meilleur plan avant le week-end.", "جمعة ديال التمرين: أحسن بلان قبل الويكاند."],
  ["Día de pierna hecho. Hoy subir escaleras será un deporte extremo.", "Leg day done. Climbing stairs today will be an extreme sport.", "Jour des jambes fait. Monter les escaliers aujourd'hui sera un sport extrême.", "نهار الرجلين سالا. اليوم طلوع الدروج غادي يكون رياضة خطيرة."],
  ["Pierna completada: lo que muchos se saltan, tú lo has hecho. 🦵", "Legs done: what many skip, you did. 🦵", "Jambes terminées : ce que beaucoup sautent, toi tu l'as fait. 🦵", "الرجلين كملو: اللي بزاف كيقفزوه، نتا درتيه. 🦵"],
  ["Piernas fuertes, base fuerte. Hoy te has ganado una buena cena.", "Strong legs, strong base. You've earned a good dinner today.", "Jambes fortes, base solide. Tu as mérité un bon dîner aujourd'hui.", "رجلين قويين، أساس قوي. اليوم ربحتي عشا مزيان."],
  ["Has hecho pierna. Mañana te vas a acordar en las escaleras. 😅", "You did legs. Tomorrow the stairs will remind you. 😅", "Tu as fait les jambes. Demain, les escaliers vont te le rappeler. 😅", "درتي الرجلين. غدا الدروج غادي يفكروك. 😅"],
  ["Entreno largo, ¿eh? Recuerda que el músculo crece descansando, no solo entrenando.", "Long workout, huh? Remember muscle grows while resting, not just training.", "Longue séance, hein ? Rappelle-toi que le muscle grandit au repos, pas seulement à l'entraînement.", "حصة طويلة، ياك؟ عقل بلي العضل كيكبر ف الراحة، ماشي غير ف التمرين."],
  ["Mucho rato hoy. Si puedes, descansa menos entre series y acabarás antes.", "That was a long one. If you can, rest less between sets and you'll finish sooner.", "C'était long aujourd'hui. Si tu peux, repose-toi moins entre les séries et tu finiras plus tôt.", "بزاف ديال الوقت اليوم. إلا قدرتي، ريّح قل بين السيريات وتسالي بكري."],
  ["Entreno nocturno hecho. Ahora cena ligera y a dormir pronto.", "Night workout done. Now a light dinner and early to bed.", "Séance de nuit faite. Maintenant dîner léger et au lit tôt.", "حصة الليل سالات. دابا عشا خفيف وسير تنعس بكري."],
  ["Bien por entrenar, aunque sea tarde. Hoy, a la cama sin pantallas. 😴", "Good job training, even this late. Tonight, no screens in bed. 😴", "Bien joué de t'entraîner, même tard. Ce soir, au lit sans écrans. 😴", "مزيان حيت تمرنتي، واخا معطل. الليلة، للفراش بلا شاشات. 😴"],
  ["Entreno hecho, aunque con series pendientes. La próxima, a por todas.", "Workout done, though with sets left. Next time, go for all of them.", "Séance faite, mais avec des séries en attente. La prochaine fois, fais-les toutes.", "الحصة سالات، ولكن باقيين سيريات. المرة الجاية، ديرهم كاملين."],
  ["Bien hecho hoy. La próxima vez, haz todas las series y me pondré amarillo.", "Well done today. Do every set next time and I'll turn yellow.", "Bravo pour aujourd'hui. La prochaine fois, fais toutes les séries et je deviendrai jaune.", "برافو عليك اليوم. المرة الجاية دير السيريات كاملين ونولي صفر."],
  ["Aquí estoy. Cuando te apetezca, me avisas y entrenamos.", "I'm here. Whenever you feel like it, let me know and we'll train.", "Je suis là. Quand tu veux, préviens-moi et on s'entraîne.", "أنا هنا. فاش ما بغيتي، علمني ونتمرنو."],
  ["Hoy no hay nada programado. Tú decides, {x}.", "Nothing planned today. Your call, {x}.", "Rien de prévu aujourd'hui. C'est toi qui décides, {x}.", "اليوم ما كاين والو مبرمج. نتا اللي كتقرر، {x}."],
  ["¡Mira quién ha vuelto! Lo difícil ya está hecho.", "Look who's back! The hard part is done.", "Regarde qui est de retour ! Le plus dur est fait.", "شوف شكون رجع! الصعيب سالا."],
  ["Volver es lo que importa. Hoy empieza otra racha.", "Coming back is what matters. A new streak starts today.", "Revenir, c'est ce qui compte. Une nouvelle série commence aujourd'hui.", "الرجوع هو المهم. اليوم كتبدا سلسلة جديدة."],
  // Apix según el momento del día (mañana, tarde, noche)
  ["Buenos días, {x}. Hoy descansas: buen desayuno y a disfrutar del día.", "Good morning, {x}. Rest day today: have a good breakfast and enjoy your day.", "Bonjour, {x}. Repos aujourd'hui : bon petit-déjeuner et profite de ta journée.", "صباح الخير، {x}. اليوم راحة: فطر مزيان واستمتع بنهارك."],
  ["Hoy no hay pesas. Si te apetece, un paseo también suma.", "No weights today. If you feel like it, a walk counts too.", "Pas de poids aujourd'hui. Si ça te dit, une balade compte aussi.", "اليوم ما كاينش الحديد. إلا بغيتي، شي تمشية حتى هي كتحسب."],
  ["Tarde libre. Unos estiramientos de 10 minutos te sentarían genial.", "Free afternoon. 10 minutes of stretching would do you good.", "Après-midi libre. 10 minutes d'étirements te feraient du bien.", "العشية حرة. 10 دقايق ديال التمديد غادي تجي معاك مزيان."],
  ["Buenas noches, {x}. Duerme bien: es cuando más creces.", "Good night, {x}. Sleep well: that's when you grow the most.", "Bonne nuit, {x}. Dors bien : c'est là que tu grandis le plus.", "تصبح على خير، {x}. نعس مزيان: هادي هي الوقت فين كتكبر كثر."],
  ["Se acaba el día de descanso. Mañana, con las pilas cargadas.", "Rest day's almost over. Tomorrow, fully recharged.", "La journée de repos se termine. Demain, batteries rechargées.", "نهار الراحة قرب يسالي. غدا، بالبطارية عامرة."],
  ["Entreno completo y aún es por la mañana. ¡El resto del día es tuyo!", "Full workout done and it's still morning. The rest of the day is yours!", "Séance complète et c'est encore le matin. Le reste de la journée est à toi !", "الحصة كاملة ومازال الصباح. باقي النهار ديالك!"],
  ["Has entrenado temprano y sin dejarte nada. Ahora, un buen desayuno.", "You trained early and didn't skip a thing. Now, a good breakfast.", "Tu t'es entraîné tôt sans rien sauter. Maintenant, un bon petit-déjeuner.", "تمرنتي بكري وما خليتي والو. دابا، فطور مزيان."],
  ["Entreno hecho tan pronto. Eso es disciplina, {x}.", "Workout done this early. That's discipline, {x}.", "Séance faite si tôt. Ça, c'est de la discipline, {x}.", "الحصة سالات بكري. هادا هو الانضباط، {x}."],
  ["Lo difícil del día ya está hecho. Ahora, a por todo lo demás. 💪", "The hardest part of the day is done. Now, go get the rest. 💪", "Le plus dur de la journée est fait. Maintenant, à toi le reste. 💪", "الصعيب ديال النهار سالا. دابا، سير لكلشي آخر. 💪"],
  ["Entreno completo. Ahora cena bien y a dormir, que es cuando creces.", "Full workout done. Now have a good dinner and get to bed: that's when you grow.", "Séance complète. Maintenant, bon dîner et au lit : c'est là que tu grandis.", "الحصة كاملة. دابا تعشى مزيان وسير تنعس، حيت تما فين كتكبر."],
  ["Buen trabajo hoy, {x}. Esta noche, a descansar como un campeón.", "Great work today, {x}. Tonight, rest like a champion.", "Beau travail aujourd'hui, {x}. Ce soir, repose-toi comme un champion.", "خدمة مزيانة اليوم، {x}. هاد الليلة، ريّح بحال شي بطل."],
  ["Hoy ya has cumplido. Deja el móvil pronto y duerme bien. 😴", "You've done your part today. Put your phone down early and sleep well. 😴", "Tu as fait ta part aujourd'hui. Lâche ton téléphone tôt et dors bien. 😴", "اليوم درتي اللي عليك. خلي التيليفون بكري ونعس مزيان. 😴"],
  ["Te faltan {x} {x} para tu reto «{x}» y quedan {x} días. ¡Tú puedes!", "You need {x} more {x} for your challenge “{x}” and there are {x} days left. You can do it!", "Il te manque {x} {x} pour ton défi « {x} » et il reste {x} jours. Tu peux le faire !", "خاصك {x} {x} للتحدي ديالك «{x}» وباقي {x} أيام. تقدر!"],
  ["Quedan {x} días de reto y te faltan {x} {x}. Poco a poco se llega.", "{x} days of challenge left and you need {x} more {x}. Step by step you'll get there.", "Il reste {x} jours de défi et il te manque {x} {x}. Petit à petit, on y arrive.", "باقي {x} أيام ف التحدي وخاصك {x} {x}. شوية بشوية كتوصل."],
  ["Hoy acaba tu reto «{x}». Faltan {x} {x}: ¡a por ello!", "Your challenge “{x}” ends today. {x} {x} to go: go for it!", "Ton défi « {x} » se termine aujourd'hui. Il reste {x} {x} : vas-y !", "التحدي ديالك «{x}» كيسالي اليوم. باقي {x} {x}: يالله!"],
  ["¡Lo has conseguido! Reto «{x}» completado. Estoy muy orgulloso.", "You did it! Challenge “{x}” completed. I'm so proud.", "Tu as réussi ! Défi « {x} » terminé. Je suis très fier.", "درتيها! التحدي «{x}» تكمل. أنا فرحان بزاف."],
  ["Un reto le da emoción a la semana. ¿Te creas uno en Progreso → Mis retos?", "A challenge makes the week exciting. Create one in Progress → My challenges?", "Un défi rend la semaine plus excitante. Tu en crées un dans Progrès → Mes défis ?", "التحدي كيعطي حماس للسيمانة. تصاوب واحد ف التقدم ← التحديات ديالي؟"],
  ["¡Hola, {x}! ¿Qué entrenamos hoy?", "Hi, {x}! What are we training today?", "Salut, {x} ! On entraîne quoi aujourd'hui ?", "سلام، {x}! شنو نتمرنو اليوم؟"],
  ["Aquí estoy, listo para la próxima serie.", "Here I am, ready for the next set.", "Je suis là, prêt pour la prochaine série.", "ها أنا، واجد للسيري الجاية."],
  ["¡Entreno número {x}! Cada uno ha contado. ¡Enhorabuena, {x}!", "Workout number {x}! Every one has counted. Congratulations, {x}!", "Séance numéro {x} ! Chacune a compté. Félicitations, {x} !", "الحصة رقم {x}! كل وحدة حسبات. مبروك، {x}!"],
  ["¡{x} entrenos conmigo! Esto ya no es suerte, es constancia.", "{x} workouts with me! This isn't luck anymore, it's consistency.", "{x} séances avec moi ! Ce n'est plus de la chance, c'est de la régularité.", "{x} حصص معايا! هادي ماشي زهر، هادي استمرارية."],
  ["¡{x} semanas seguidas de racha! Esto ya es un hábito. 🔥", "{x} weeks in a row! This is a habit now. 🔥", "{x} semaines de suite ! C'est devenu une habitude. 🔥", "{x} سيمانات متتابعين! هادي ولات عادة. 🔥"],
  ["¡Racha de {x} semanas! Pocos llegan hasta aquí, {x}.", "A {x}-week streak! Few people get this far, {x}.", "Série de {x} semaines ! Peu de gens arrivent jusqu'ici, {x}.", "سلسلة ديال {x} سيمانات! قلال اللي كيوصلو لهنا، {x}."],
  ["¡Has vuelto! Te echaba de menos. El entreno de hoy ya cuenta.", "You're back! I missed you. Today's workout already counts.", "Tu es revenu ! Tu m'as manqué. La séance d'aujourd'hui compte déjà.", "رجعتي! توحشتك. التمرين ديال اليوم راه محسوب."],
  ["¡Qué alegría verte otra vez, {x}! Lo importante es volver.", "So good to see you again, {x}! What matters is coming back.", "Quelle joie de te revoir, {x} ! L'important, c'est de revenir.", "فرحت بزاف نشوفك مرة أخرى، {x}! المهم هو ترجع."],
  ["Hoy toca entrenar. Y no, mirar vídeos de gimnasio no cuenta. 😏", "Training day. And no, watching gym videos doesn't count. 😏", "C'est jour d'entraînement. Et non, regarder des vidéos de muscu ne compte pas. 😏", "اليوم عندك التمرين. ولا، تفرج ف فيديوهات الجيم ما كيحسبش. 😏"],
  ["Las pesas no se levantan solas… ni mirándolas.", "Weights don't lift themselves… not even if you stare at them.", "Les poids ne se soulèvent pas tout seuls… même en les regardant.", "الحديد ما كيتهزش بوحدو… حتى إلا بقيتي كتشوف فيه."],
  ["¿Entrenamos o seguimos mirando el móvil?", "Are we training or still staring at the phone?", "On s'entraîne ou on continue à regarder le téléphone ?", "نتمرنو ولا نبقاو نشوفو ف التيليفون؟"],
  ["Venga, {x}, que el sofá ya tiene tu forma.", "Come on, {x}, the couch already has your shape.", "Allez, {x}, le canapé a déjà ta forme.", "يالله، {x}، الكنبة ولات فيها الشكل ديالك."],
  ["{x}. Lo pone en tu rutina, a mí no me mires. 😏", "{x}. It's in your routine, don't look at me. 😏", "{x}. C'est dans ton programme, ne me regarde pas. 😏", "{x}. راه مكتوب ف الروتين ديالك، ما تشوفش فيا. 😏"],
  ["Hoy {x}. Tienes cita con {x}. No llegues tarde. 😏", "Today: {x}. You have a date with {x}. Don't be late. 😏", "Aujourd'hui : {x}. Tu as rendez-vous avec {x}. Ne sois pas en retard. 😏", "اليوم {x}. عندك موعد مع {x}. ما تعطلش. 😏"],
  ["Toca {x}. Cuanto antes empieces, antes me callo.", "It's {x}. The sooner you start, the sooner I shut up.", "C'est {x}. Plus tôt tu commences, plus tôt je me tais.", "عندك {x}. شحال ما بديتي بكري، شحال ما سكتت بكري."],
  ["Aquí estoy, {x}. Esperando. Como siempre. 😏", "Here I am, {x}. Waiting. As always. 😏", "Je suis là, {x}. J'attends. Comme toujours. 😏", "ها أنا هنا، {x}. كنتسنى. بحال ديما. 😏"],
  ["Hoy toca {x}. Ni se te ocurra saltártelo. 😏", "Today is {x}. Don't even think about skipping it. 😏", "Aujourd'hui c'est {x}. Et n'essaie même pas d'y échapper. 😏", "اليوم عندك {x}. ما تفكرش حتى تزقلو. 😏"],
  ["Toca {x}. Empiezas con {x}… a ver si esta vez le subes algo.", "It's {x}. You start with {x}… let's see if you add some weight this time.", "C'est {x}. Tu commences par {x}… voyons si tu montes un peu cette fois.", "عندك {x}. غادي تبدا ب {x}… نشوفو واش هاد المرة تزيد شوية."],
  ["Vaya, {x} en {x}. Al final no eras tan flojo. 😏", "Well, {x} on {x}. Turns out you're not that weak. 😏", "Tiens, {x} en {x}. Finalement, t'es pas si faible. 😏", "واو، {x} ف {x}. طلعتي ماشي ضعيف بزاف. 😏"],
  ["{x}: llevas {x} días sin mejorar.", "{x}: {x} days without improving.", "{x} : {x} jours sans progresser.", "{x}: عندك {x} يوم بلا ما تتحسن."],
  ["{x}: haces pocas series a la semana ({x} de unas {x}).", "{x}: you do few sets per week ({x} of about {x}).", "{x} : tu fais peu de séries par semaine ({x} sur environ {x}).", "{x}: كدير سيريات قلال ف السيمانة ({x} من تقريبا {x})."],
  ["Con {x} serie más en {x} ({x}) lo trabajarías mejor. Pasaría de {x} a {x} series.", "With {x} more set of {x} ({x}) you’d train it better. It would go from {x} to {x} sets.", "Avec {x} série de plus en {x} ({x}), tu le travaillerais mieux. On passerait de {x} à {x} séries.", "ب{x} سيري زايدة ف {x} ({x}) غادي تخدمو مزيان. غادي يدوز من {x} ل {x} سيريات."],
  ["¡{x} en {x}! Apúntatelo: hoy eres más fuerte que nunca.", "{x} on {x}! Write it down: today you’re stronger than ever.", "{x} en {x} ! Note-le : aujourd’hui tu es plus fort que jamais.", "{x} ف {x}! كتبها: اليوم نتا أقوى من أي وقت."],
  ["{x} en {x}. Vale, ahora ya puedes presumir… un poquito.", "{x} on {x}. Fine, now you can show off… a little.", "{x} en {x}. Bon, maintenant tu peux frimer… un peu.", "{x} ف {x}. واخا، دابا تقدر تفوحر… شوية."],
  ["¡Récord en {x}: {x}! Vale, lo admito: me has impresionado.", "Record in {x}: {x}! OK, I admit it: you impressed me.", "Record en {x} : {x} ! Bon, je l'avoue : tu m'as impressionné.", "ريكورد ف {x}: {x}! صافي، كنعترف: عجبتيني."],
  ["{x} en {x}… ¿Seguro que no te ayudó nadie? 😏 ¡Récord!", "{x} on {x}… Sure nobody helped you? 😏 Record!", "{x} en {x}… Sûr que personne ne t'a aidé ? 😏 Record !", "{x} ف {x}… متأكد حتى واحد ما عاونك؟ 😏 ريكورد!"],
  ["Entreno completo. Ni yo me lo esperaba. 😏", "Full workout. Even I didn't see that coming. 😏", "Séance complète. Même moi je ne m'y attendais pas. 😏", "حصة كاملة. حتى أنا ما كنتش متوقع. 😏"],
  ["Todas las series. Hoy no te puedo vacilar… y eso me fastidia.", "Every set. I can't tease you today… and that annoys me.", "Toutes les séries. Je ne peux pas te chambrer aujourd'hui… et ça m'énerve.", "كاع السيريات. اليوم ما نقدرش نضحك عليك… وهادشي كيقلقني."],
  ["Completo. Vale, hoy te has ganado el color amarillo.", "Complete. OK, today you've earned the yellow.", "Complet. Bon, aujourd'hui tu as mérité le jaune.", "كامل. صافي، اليوم ستاهلتي اللون الصفر."],
  ["Has entrenado, pero te has dejado series. Medio aplauso. 👏", "You trained, but you skipped sets. Half a clap. 👏", "Tu t'es entraîné, mais tu as oublié des séries. Demi-applaudissement. 👏", "تمرنتي، ولكن خليتي سيريات. نص تصفيقة. 👏"],
  ["Bien… pero la próxima vez haz todas las series y no me oirás quejarme.", "Good… but do every set next time and you won't hear me complain.", "Bien… mais la prochaine fois, fais toutes les séries et tu ne m'entendras pas râler.", "مزيان… ولكن المرة الجاية دير السيريات كاملين وما غاديش تسمعني كنشكي."],
  ["Descanso. Hoy crecen tus músculos, aunque tú no te muevas del sofá. 😏", "Rest day. Your muscles grow today, even if you don't leave the couch. 😏", "Repos. Tes muscles grandissent aujourd'hui, même si tu ne quittes pas le canapé. 😏", "راحة. العضلات كتكبر اليوم، ماشي نتا فوق الكنبة. 😏"],
  ["Hoy libras. Mañana no te escapas.", "Day off today. Tomorrow you won't escape.", "Tu es libre aujourd'hui. Demain, tu ne m'échapperas pas.", "اليوم عطلة. غدا ما تهربش."],
  ["Día libre. Aprovecha para dormir, que buena falta te hace.", "Day off. Get some sleep, you really need it.", "Jour libre. Profites-en pour dormir, t'en as bien besoin.", "نهار حر. نعس مزيان، راك محتاجو."],
  ["Descansa, que mañana te toca sufrir un poco. 😈", "Rest up, tomorrow you're going to suffer a bit. 😈", "Repose-toi, demain tu vas souffrir un peu. 😈", "ارتاح، غدا غادي تعذب شوية. 😈"],
  ["Hoy toca descanso. No te acostumbres. 😏", "Rest day. Don't get used to it. 😏", "Repos aujourd'hui. Ne t'y habitue pas. 😏", "اليوم راحة. ما تولفش. 😏"],
  ["Día libre. Disfruta del sofá, que mañana te quiero ver sudar.", "Day off. Enjoy the couch, tomorrow I want to see you sweat.", "Jour libre. Profite du canapé, demain je veux te voir transpirer.", "نهار حر. استمتع بالكنبة، غدا بغيت نشوفك عرقان."],
  ["Descansa, campeón. Bueno, campeón… ya veremos.", "Rest, champ. Well, champ… we'll see.", "Repose-toi, champion. Enfin, champion… on verra.", "ريّح، يا البطل. واخا، البطل… غادي نشوفو."],
  ["{x} semanas de racha tiradas a la basura. Bravo. 👏", "A {x}-week streak thrown in the bin. Bravo. 👏", "{x} semaines de série à la poubelle. Bravo. 👏", "{x} سيمانات ديال السلسلة ف الزبل. برافو. 👏"],
  ["Has perdido {x} semanas de racha. ¿El sofá te tenía secuestrado?", "You lost a {x}-week streak. Was the couch holding you hostage?", "Tu as perdu {x} semaines de série. Le canapé t'a kidnappé ?", "ضيعتي {x} سيمانات ديال السلسلة. واش الكنبة كانت شادّاك؟"],
  ["¿Qué pasa, {x}? ¿Hoy vienes a entrenar o a mirarme?", "What's up, {x}? Here to train today or just to look at me?", "Quoi de neuf, {x} ? Tu viens t'entraîner ou me regarder ?", "شنو كاين، {x}؟ جيتي تتمرن ولا تشوف فيا؟"],
  ["Soy Apix y tengo más constancia que tú. De momento. 😏", "I'm Apix and I'm more consistent than you. For now. 😏", "Je suis Apix et je suis plus régulier que toi. Pour l'instant. 😏", "أنا Apix وعندي الاستمرارية كثر منك. دابا. 😏"],
  // Inicio: entreno de un día anterior sin hacer
  ["Pendiente del lunes", "Pending from Monday", "En attente depuis lundi", "باقي ديال نهار الثنين"],
  ["Pendiente del martes", "Pending from Tuesday", "En attente depuis mardi", "باقي ديال نهار الثلاثاء"],
  ["Pendiente del miércoles", "Pending from Wednesday", "En attente depuis mercredi", "باقي ديال نهار الأربعاء"],
  ["Pendiente del jueves", "Pending from Thursday", "En attente depuis jeudi", "باقي ديال نهار الخميس"],
  ["Pendiente del viernes", "Pending from Friday", "En attente depuis vendredi", "باقي ديال نهار الجمعة"],
  ["Pendiente del sábado", "Pending from Saturday", "En attente depuis samedi", "باقي ديال نهار السبت"],
  ["Pendiente del domingo", "Pending from Sunday", "En attente depuis dimanche", "باقي ديال نهار الأحد"],
  ["Récord: {x}", "Record: {x}", "Record : {x}", "الريكورد: {x}"],
  // Retos personales
  ["{x}: {x} kg × {x}", "{x}: {x} kg × {x}", "{x} : {x} kg × {x}", "{x}: {x} كيلو × {x}"],
  ["Hasta el {x}", "Until {x}", "Jusqu’au {x}", "حتى ل {x}"],
  ["Empieza el {x}", "Starts on {x}", "Commence le {x}", "كيبدا ف {x}"],
  ["Vas bien: te falta {x} {x}.", "You’re on track: {x} {x} to go.", "Tu es dans les temps : il te manque {x} {x}.", "غادي مزيان: باقي ليك {x} {x}."],
  ["Vas bien: te faltan {x} {x}.", "You’re on track: {x} {x} to go.", "Tu es dans les temps : il te manque {x} {x}.", "غادي مزيان: باقي ليك {x} {x}."],
  ["Vas justo: te falta {x} {x}.", "It’s tight: {x} {x} to go.", "C’est juste : il te manque {x} {x}.", "الوقت قليل: باقي ليك {x} {x}."],
  ["Vas justo: te faltan {x} {x}.", "It’s tight: {x} {x} to go.", "C’est juste : il te manque {x} {x}.", "الوقت قليل: باقي ليك {x} {x}."],
  ["¡Reto «{x}» conseguido! Sabía que podías. ¿Te pones otro más difícil?", "Challenge “{x}” achieved! I knew you could. Fancy a harder one?", "Défi « {x} » réussi ! Je savais que tu pouvais. Tu t’en fixes un plus dur ?", "التحدي «{x}» تحقق! كنت عارف بللي قادر. تدير واحد صعب كثر؟"],
  ["¡Lo has conseguido! Reto «{x}» completado. Estoy muy orgulloso.", "You did it! Challenge “{x}” completed. I’m very proud.", "Tu as réussi ! Défi « {x} » terminé. Je suis très fier.", "حققتيها! التحدي «{x}» كمل. فرحان بيك بزاف."],
  // La más genérica va la última: si no, se adelanta a las frases completas y las deja a medias
  ["Te faltan {x}", "{x} to go", "Il te reste {x}", "باقي ليك {x}"]
];

let traductorDicc = null;        // diccionario: clave en español → texto traducido
let traductorPatrones = [];
const traductorCache = new Map();

// Las plantillas más largas van primero: si no, una corta («{x} entrenos») se quedaba con la frase de una más concreta
// y el resto salía en español
function patronesOrdenados() {
  const letras = function (p) { return p[0].replace(/\{x\}/g, "").length; };
  return PATRONES.slice().sort(function (a, b) { return letras(b) - letras(a); });
}
function prepararTraductor() {
  if (traductorDicc || IDIOMA_ACTUAL === "es") return;
  // La lista del idioma elegido (la carga index.html). Si aún no ha llegado, se intenta luego.
  if (typeof TRADUCCIONES === "undefined" || !TRADUCCIONES[IDIOMA_ACTUAL]) return;
  traductorDicc = TRADUCCIONES[IDIOMA_ACTUAL];
  // Columna de cada idioma en PATRONES: inglés 1, francés 2, darija 3
  const col = { en: 1, fr: 2, ary: 3 }[IDIOMA_ACTUAL];
  traductorPatrones = patronesOrdenados().map(function (p) {
    // "Hola, {x}" → /^Hola, (.+?)$/  (los caracteres especiales se escapan)
    const partes = p[0].split("{x}").map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); });
    return { re: new RegExp("^" + partes.join("(.+?)") + "$"), destino: p[col] || p[2] };
  });
}

// Traduce un texto. Si no lo encuentra, lo devuelve tal cual.
function tr(texto) {
  if (IDIOMA_ACTUAL === "es" || !texto) return texto;
  prepararTraductor();
  if (!traductorDicc) return texto;
  if (traductorCache.has(texto)) return traductorCache.get(texto);
  const r = traducirSinCache(texto);
  if (traductorCache.size > 5000) traductorCache.clear();
  traductorCache.set(texto, r);
  return r;
}

function traducirSinCache(texto) {
  // Se respetan los espacios del principio y del final
  const ini = texto.match(/^\s*/)[0], fin = texto.match(/\s*$/)[0];
  const limpio = texto.trim().replace(/\s+/g, " ");
  if (!limpio || !/[a-záéíóúñ]/i.test(limpio)) return texto;
  // Varias líneas: cada una por separado
  if (limpio.indexOf("\n") >= 0) return texto.split("\n").map(tr).join("\n");
  const t = traducirFrase(limpio);
  return t === null ? texto : ini + t + fin;
}

// Devuelve la traducción o null si no la conoce
function traducirFrase(frase) {
  // 1. Tal cual, cambiando los números por {n}
  const numeros = [];
  const clave = frase.replace(/\d+(?:[.,]\d+)?/g, function (n) { numeros.push(n); return "{n}"; });
  if (numeros.length && traductorDicc[frase] !== undefined) return traductorDicc[frase];     // guardado con su número (p. ej. «1RM»)
  const encontrado = traductorDicc[clave];
  if (encontrado !== undefined) {
    let k = 0;
    return encontrado.replace(/\{n\}/g, function () { return numeros[k++] || ""; });
  }
  // 2. Con un trozo variable
  for (const p of traductorPatrones) {
    const m = frase.match(p.re);
    if (!m) continue;
    let k = 1;
    return p.destino.replace(/\{x\}/g, function () { const trozo = m[k++] || ""; const t = traducirFrase(trozo); return t === null ? trozo : t; });
  }
  // 3. Empieza en minúscula (p. ej. el nombre de un ejercicio dentro de una frase): se prueba con mayúscula
  const primera = frase.charAt(0);
  if (primera !== primera.toUpperCase()) {
    const t = traducirFrase(primera.toUpperCase() + frase.slice(1));
    if (t !== null) return t.charAt(0).toLowerCase() + t.slice(1);
  }
  // 4. Varias frases seguidas: se traduce cada una (tienen que conocerse todas)
  // (sin "lookbehind" en la expresión regular: así funciona también en iPhone antiguos)
  const frases = [];
  let resto = frase;
  const corte = /([.!?…])\s+(?=[¡¿A-ZÁÉÍÓÚÑ0-9{])/;
  let m;
  while ((m = resto.match(corte))) {
    frases.push(resto.slice(0, m.index + 1));
    resto = resto.slice(m.index + m[0].length);
  }
  frases.push(resto);
  if (frases.length > 1) {
    const trad = frases.map(traducirFrase);
    if (trad.every(function (t) { return t !== null; })) return trad.join(" ");
  }
  // 5. Partes separadas por " · ", ", ", " / " o " y " (listas): cada parte por su cuenta
  // Con " · " basta con que se conozca alguna parte; con los demás tienen que conocerse todas.
  // La " y " de las listas («Glúteos y Isquiotibiales») se cambia por la del idioma («and», «et»…)
  const Y = { en: " and ", fr: " et ", ary: " و " }[IDIOMA_ACTUAL] || " y ";
  for (const sep of [" · ", ", ", " / ", " y ", " e "]) {
    if (frase.indexOf(sep) < 0) continue;
    const partes = frase.split(sep);
    let conocidas = 0;
    const trad = partes.map(function (p) { const t = traducirFrase(p); if (t !== null) conocidas++; return t === null ? p : t; });
    if (sep === " · " ? conocidas > 0 : conocidas === partes.length) return trad.join(sep === " y " || sep === " e " ? Y : sep);
  }
  // 6. Con un punto al final (por ejemplo, el último elemento de una lista): se prueba sin él
  if (frase.length > 1 && frase.charAt(frase.length - 1) === ".") {
    const t = traducirFrase(frase.slice(0, -1));
    if (t !== null) return t.slice(-1) === "." ? t : t + ".";      // «23 nov.» ya acaba en punto
  }
  return null;
}

// ---------- Traducir la pantalla ----------
const ATRIBUTOS_TRADUCIBLES = ["placeholder", "aria-label", "title"];

// No se traducen: código, estilos, lo que escribe el usuario y lo marcado con data-no-traducir
function saltarElemento(el) {
  return !el || el.closest("script, style, [data-no-traducir], [contenteditable]");
}

// Recordamos lo que ya hemos traducido nosotros, para no volver a traducirlo (evita bucles)
const traducidoPorMi = new WeakMap();

// Lee un número escrito en cualquier idioma: "7.340", "7,340", "62,5" o "62.5".
// Un separador seguido de exactamente 3 cifras es de miles; si no, es el decimal.
function leerNumeroLocal(t) {
  t = t.replace(/[\s\u00a0\u202f]/g, "");
  t = t.replace(/[.,](?=\d{3}(?:[.,]|$))/g, "");
  return parseFloat(t.replace(",", "."));
}
// Si el usuario usa libras, cambia "80 kg" por "176,5 lb" en todo el texto de la pantalla
function convertirUnidades(texto) {
  if (typeof usaLibras !== "function" || !usaLibras() || texto.indexOf("kg") < 0) return texto;
  return texto.replace(/(\d[\d.,\u00a0\u202f]*\d|\d)\s?kg\b/g, function (todo, num) {
    const kg = leerNumeroLocal(num);
    if (isNaN(kg)) return todo;
    const lb = kg * KG_A_LB;
    const redondo = lb >= 1000 ? Math.round(lb) : Math.round(lb * 2) / 2;
    return redondo.toLocaleString(localeApp()) + " lb";
  }).replace(/\bkg\b/g, "lb").replace(/\bKg\b/g, "Lb").replace(/\bKG\b/g, "LB");
}

// En inglés los decimales van con punto: "42,5 kg" → "42.5 kg" (los miles, como "1,250", no se tocan)
function decimales(texto) { return IDIOMA_ACTUAL === "en" ? texto.replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2") : texto; }

function traducirNodoTexto(n) {
  if (traducidoPorMi.get(n) === n.nodeValue) return;
  if (saltarElemento(n.parentElement) || n.parentElement.closest("textarea")) return;
  const nuevo = decimales(convertirUnidades(IDIOMA_ACTUAL === "es" ? n.nodeValue : tr(n.nodeValue)));
  if (nuevo !== n.nodeValue) { n.nodeValue = nuevo; traducidoPorMi.set(n, nuevo); }
}

function traducirAtributos(el) {
  if (saltarElemento(el)) return;
  let hechos = traducidoPorMi.get(el);
  for (const a of ATRIBUTOS_TRADUCIBLES) {
    const v = el.getAttribute(a);
    if (!v || (hechos && hechos[a] === v)) continue;
    const nuevo = tr(v);
    if (nuevo !== v) {
      el.setAttribute(a, nuevo);
      if (!hechos) { hechos = {}; traducidoPorMi.set(el, hechos); }
      hechos[a] = nuevo;
    }
  }
}

function traducirArbol(raiz) {
  if (raiz.nodeType === 3) { traducirNodoTexto(raiz); return; }
  if (raiz.nodeType !== 1) return;
  traducirAtributos(raiz);
  const recorrido = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n;
  while ((n = recorrido.nextNode())) {
    if (n.nodeType === 3) traducirNodoTexto(n); else traducirAtributos(n);
  }
}

function iniciarTraductor() {
  document.documentElement.lang = IDIOMA_ACTUAL;
  // La darija se escribe de derecha a izquierda: toda la app se da la vuelta
  document.documentElement.dir = IDIOMAS_RTL[IDIOMA_ACTUAL] ? "rtl" : "ltr";
  // En español no hace falta traducir, pero el observador sigue activo para pasar kg a libras si se eligen
  if (IDIOMA_ACTUAL !== "es") { prepararTraductor(); document.title = tr(document.title); }
  traducirArbol(document.body);
  new MutationObserver(function (cambios) {
    for (const c of cambios) {
      if (c.type === "childList") { for (const n of c.addedNodes) traducirArbol(n); }
      else if (c.type === "characterData") traducirNodoTexto(c.target);
      else if (c.type === "attributes") traducirAtributos(c.target);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS_TRADUCIBLES });
}
