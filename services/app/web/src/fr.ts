// The site's pages in French (/fr/): the same Copy as English, with the same numbers from the same constants. "Vous",
// short sentences; commands, file names and product names stay as they are. The spaces before : ; ? ! % and inside
// « » are no-break spaces (U+00A0), as French typography asks.
import type { Copy } from "./copy";
import { RESULT_WITHIN_LINES } from "./readme/clean-env";
import {
	H1_WITHIN_NONEMPTY_LINES,
	IMAGE_WITHIN_LINES,
	INSTALL_WITHIN_LINES,
	MAX_BADGES_BEFORE_CODE,
	MAX_PROSE_WORDS_BEFORE_CODE,
} from "./readme/first-screen";
import { POINTS_LOST_PER_BROKEN_LINK } from "./readme/links";
import {
	FOLDER_COMMANDS,
	MAX_QUICKSTART_COMMANDS,
	TRANSLATION_FOLDERS,
} from "./readme/quickstart";
import {
	READING_EASE_FULL_MARKS,
	READING_EASE_ZERO,
} from "./readme/readability";
import { TAGLINE_POINTS_BY_DISTINCT } from "./readme/score";
import {
	README_PITCH_WORDS,
	WEBSITE_PITCH_MIN_OVERLAP,
} from "./readme/website";
import { SITE } from "./site";
import { MAX_REDIRECTS } from "./website";

/** 1.5 is written 1,5 in French. */
const decimal = (n: number) => String(n).replace(".", ",");

const TAGLINE = "Votre README noté sur 100, et comment corriger chaque défaut";

export const FR: Copy = {
	tagline: TAGLINE,
	homeTitle: "README Score : votre README noté sur 100, corrections comprises",
	description:
		"Entrez un dépôt GitHub ou collez un README : une note sur 100, les sections trouvées et manquantes, et comment corriger chaque défaut. Sans IA.",
	faq: [
		{
			q: "Comment la note du README est-elle calculée ?",
			a: "À partir de 33 vérifications en huit groupes : les sections qu’un lecteur attend pour votre type de projet (27 points), le premier écran (20), la lisibilité (10), le démarrage rapide (10), une installation qui marche en partant de zéro (10), les liens (8), l’accroche et l’orthographe du nom (5), et la présence sur le site web du produit du titre, de la présentation, de la première commande et de la commande d’installation du README (10). Une vérification sans objet est laissée de côté, et la note est le nombre de points obtenus sur le nombre de points qui comptent. Tous les seuils sont sur la page des vérifications.",
		},
		{
			q: "Y a-t-il de l’IA ?",
			a: "Non. Chaque vérification est une règle fixe : un motif, un comptage ou une formule. Le même README obtient toujours la même note, et chaque remarque indique la ligne à modifier.",
		},
		{
			q: "Quels dépôts peut-il lire ?",
			a: "Les dépôts GitHub publics. Il lit le README, l’arborescence des fichiers, les manifestes de paquets, les fichiers llms.txt et les README traduits à un commit donné, et indique ce commit dans le résultat. Pour tout le reste, collez le README.",
		},
		{
			q: "Comment sait-il de quel type de projet il s’agit ?",
			a: "D’après les fichiers : un champ bin dans package.json indique un outil CLI, un framework web une application ou une API, un champ main une bibliothèque ; pyproject.toml, Cargo.toml et go.mod sont lus de la même façon. Dans un README collé, il cherche des indices comme npm install -g ou GET /users. Vous pouvez choisir un autre type sur la page de résultat.",
		},
		{
			q: "Y a-t-il une API ou un badge ?",
			a: "Oui : /api/score?repo=owner/name répond en JSON, /badge/owner/name.svg est un badge avec la note, et /mcp est un serveur MCP avec un seul outil, score_readme, pour Claude, ChatGPT, Cursor ou Codex. Aucun ne demande de clé.",
		},
		{
			q: "Qu’est-ce qui est conservé ?",
			a: "Rien de ce qui concerne un README ou un dépôt n’est gardé sur disque. Le résultat d’un dépôt reste en mémoire dix minutes, pour qu’un lien partagé n’interroge pas GitHub une nouvelle fois, puis il est oublié. Un README collé est noté puis effacé. Une requête qui échoue est journalisée sous forme de code d’erreur, sans le README ni le nom du dépôt. Aucun cookie. Les appels aux outils MCP sont comptés : un nom d’outil et un total dans le stockage Cloudflare Durable Object, rien sur l’appel lui-même, publics sur /api/count.",
		},
		{
			q: "D’où viennent les vérifications ?",
			a: "Du tableau de bord que Flisk applique à son propre README à chaque pull request. Pour un même fichier, les résultats du premier écran, de la lisibilité et de l’accroche sont ici ceux de ce tableau de bord.",
		},
	],
	skipLink: "Aller au contenu",
	navLabel: "Site",
	navHome: "Noter un README",
	navChecks: "Vérifications",
	navAbout: "À propos",
	bar: "Notez n’importe quel README sur 100 et voyez comment corriger chaque défaut.",
	footer:
		" : sans IA, sans JavaScript, sans cookies, et votre README n’est jamais conservé. La police, Flisk Sans, est chargée depuis GitHub (raw.githubusercontent.com), qui reçoit votre adresse IP.",
	openSource: "Open source",
	madeBy: ", créé par",
	typeDetect: "Type de projet : détection automatique",
	types: {
		cli: "Outil CLI",
		library: "Bibliothèque",
		app: "Application full-stack",
		api: "API backend",
	},
	repoLabel: "Dépôt GitHub",
	scoreIt: "Noter",
	pasteSummary: "Ou collez un README",
	pastePlaceholder: "# Mon projet",
	pasteLabel: "README en Markdown",
	websitePlaceholder: "Site web à comparer (facultatif) : https://example.com",
	websiteLabel: "Site web du produit, facultatif",
	typeLabel: "Type de projet",
	scoreReadme: "Noter le README",
	tryExamples: "Essayez",
	resultNote: "Le résultat détaillé s’affiche en anglais.",
	badRepo:
		"Ce n’est pas un dépôt GitHub. Entrez owner/name ou une adresse github.com, ou collez le README.",
	sampleLabel: "Un exemple de résultat",
	sampleFile: "README.md d’un petit outil CLI",
	sampleResult: "Exemple de résultat",
	sheetLabel: "Le README, avec un repère numéroté à chaque ligne à corriger",
	markLabel: (n, line) => `Correction ${n}, ligne ${line}`,
	grade: "Niveau",
	fixFirstLine: (line) => `À corriger d’abord, ligne ${line} :`,
	// The sample README is fixed, and tests/french.test.ts fails when another check becomes its costliest.
	sampleFix: (c) =>
		`Ajoutez « ## Installation » à la ligne ${c.line}, avant « Usage ». Un bloc shell avec la commande d’installation, et comment vérifier qu’elle a fonctionné.`,
	groupsHeading: (n) => `${n === 8 ? "Huit" : n} groupes, 100 points`,
	group: "Groupe",
	points: "Points",
	looksAt: "Ce qui est vérifié",
	groups: {
		sections: {
			name: "Sections",
			looksAt:
				"Les sections que cherche un lecteur, pondérées selon votre type de projet",
		},
		firstScreen: {
			name: "Premier écran",
			looksAt:
				"Titre, commande d’installation, une image, peu de badges, une présentation courte",
		},
		readability: {
			name: "Lisibilité",
			looksAt: "Facilité de lecture du texte selon Flesch",
		},
		quickstart: {
			name: "Démarrage rapide",
			looksAt: "Un seul bloc, peu de commandes, des traductions concordantes",
		},
		clean: {
			name: "Marche en partant de zéro",
			looksAt:
				"Outils nommés, rien à compléter, fichiers présents, un résultat montré, une CI sur une machine vierge",
		},
		links: {
			name: "Liens",
			looksAt: "Des liens relatifs et des #ancres qui mènent quelque part",
		},
		tagline: {
			name: "Accroche",
			looksAt:
				"Une même description dans le README, les manifestes et l’encadré About de GitHub, et une seule orthographe du nom",
		},
		website: {
			name: "Site web",
			looksAt:
				"Le site web du produit : le titre du README, les mots de sa présentation, sa première commande et sa commande d’installation",
		},
	},
	leftOutHtml: (url) =>
		`Une vérification sans objet (un README collé n’a pas d’arborescence de fichiers) est laissée de côté, et la note est le nombre de points obtenus sur le nombre de points qui comptent. Tous les seuils sont sur <a href="${url}">la page des vérifications</a>.`,
	orTypeIt: "Ou tapez l’adresse",
	checksCrumb: "Vérifications",
	checksTitle: "Toutes les vérifications et tous les seuils",
	checksDescription: (n) =>
		`Les ${n} vérifications derrière la note du README, leurs points, les synonymes de chaque section et tous les seuils, tels que le code les définit.`,
	checksLede:
		"Cette page est lue dans le code qui calcule la note : les deux ne peuvent pas se contredire. Changez un nombre dans le code source et les deux changent.",
	checksHeading: "Les vérifications",
	checks: [
		[
			"Sections",
			"Pour chaque section ci-dessous, un titre dont le texte est l’un de ses synonymes ou commence par l’un d’eux en mots entiers. Le titre qui correspond au synonyme le plus fort l’emporte ; le titre principal ne compte pas. Pour une section manquante, la correction indique la ligne où l’ajouter : après la section la plus proche qui la précède dans l’ordre ci-dessous.",
		],
		[
			"Titre en haut de page",
			`Un titre # ou <h1> dans les ${H1_WITHIN_NONEMPTY_LINES} premières lignes non vides, hors du code.`,
		],
		[
			"Commande d’installation",
			`Une commande qui installe le projet, dans un bloc de code ou du code en ligne, dans les ${INSTALL_WITHIN_LINES} premières lignes. curl … | sh ne compte que si la ligne nomme le projet : l’installateur d’un autre outil ne compte donc pas.`,
		],
		[
			"Image du projet en action",
			`Une image dans les ${IMAGE_WITHIN_LINES} premières lignes, qui ne soit pas un badge.`,
		],
		[
			"Badges avant le premier bloc de code",
			`Au plus ${MAX_BADGES_BEFORE_CODE} images de badge (shields.io, badgen, badge.fury.io, tout chemin /badge) au-dessus du premier bloc de code.`,
		],
		[
			"Mots avant le premier bloc de code",
			`Au plus ${MAX_PROSE_WORDS_BEFORE_CODE} mots au-dessus du premier bloc de code, sans compter les images, les balises HTML et les cibles des liens.`,
		],
		[
			"Facilité de lecture de Flesch",
			`206,835 − 1,015 × mots par phrase − 84,6 × syllabes par mot, sur le texte (sans le code, le HTML, les tableaux, les images et les cibles des liens ; une ligne sans ponctuation finale termine une phrase). ${READING_EASE_FULL_MARKS} ou plus donne tous les points, ${READING_EASE_ZERO} ou moins aucun, de façon linéaire entre les deux.`,
		],
		[
			"Bloc de démarrage rapide",
			"Le premier bloc shell (bash, sh, console, powershell…, ou un bloc sans langage) avec une commande qui installe le projet.",
		],
		[
			"Commandes du démarrage rapide",
			`Au plus ${MAX_QUICKSTART_COMMANDS}. a && b et a; b comptent pour deux ; les commentaires, les lignes vides et la sortie après une invite $ ne comptent pas.`,
		],
		[
			"Les traductions donnent les mêmes commandes",
			`README.<lang>.md, README-<lang>.md ou README_<lang>.md à côté du README ou dans ${TRANSLATION_FOLDERS.join(", ")} : le démarrage rapide de chacun doit avoir les commandes du README, dans le même ordre. Les lignes ${FOLDER_COMMANDS.join(", ")} peuvent différer, car une traduction peut nommer son dossier dans sa propre langue. Les points diminuent avec la part de traductions qui diffèrent.`,
		],
		[
			"Les outils nécessaires sont nommés",
			"Chaque outil que les commandes utilisent (node pour npm, python pour pip, docker…) est nommé hors du démarrage rapide avec une version, avec un mot comme requires ou install, ou sous un titre Prerequisites ou Requirements.",
		],
		[
			"Rien à compléter",
			"Pas de <placeholder>, YOUR_KEY, your-token ou xxx dans les commandes du démarrage rapide : un lecteur qui copie le bloc obtient une erreur à cet endroit.",
		],
		[
			"Les fichiers utilisés existent",
			"Pour un démarrage rapide qui clone ce dépôt : les fichiers que ses commandes nomment (./scripts/dev.sh, .env.example) et les fichiers de build dont les commandes ont besoin (package.json pour npm ci, un fichier compose, Makefile, Cargo.toml, go.mod) sont dans l’arborescence. Un fichier créé par une commande précédente (cp .env.example .env) n’est pas recherché. Non vérifié sans l’arborescence, ou quand les commandes s’exécutent ailleurs.",
		],
		[
			"Montre à quoi ressemble une exécution réussie",
			`Une sortie sous une invite $ ou, dans les ${RESULT_WITHIN_LINES} lignes après le bloc, une URL (localhost), une sortie, « you should see » ou une coche, pour que le lecteur sache que l’installation a fonctionné.`,
		],
		[
			"La CI compile sur une machine vierge",
			"Un fichier de workflow dans le dépôt (GitHub Actions, GitLab CI, CircleCI, Azure Pipelines, Travis, Jenkins, Woodpecker, Drone, Bitbucket). Le workflow lui-même n’est pas lu, donc rien ne dit que la CI exécute le démarrage rapide : ajoutez une tâche qui le fait.",
		],
		[
			"Les liens relatifs sont valides",
			`Chaque [text](path), ![alt](path), [id]: path, <a href> et <img src> hors du code qui est un chemin doit désigner un fichier ou un dossier du dépôt, avec exactement la même casse. ${POINTS_LOST_PER_BROKEN_LINK} point en moins par lien cassé.`,
		],
		[
			"Les #ancres correspondent à un titre",
			"Chaque lien vers une #ancre (ou vers fichier#ancre du README lui-même) doit correspondre à l’ancre GitHub d’un titre ou à un id HTML. Les ancres vers d’autres fichiers ne sont pas vérifiées.",
		],
		[
			"Une seule accroche partout",
			`Le H1 du README, les descriptions de package.json, pyproject.toml, Cargo.toml et composer.json (et d’un package.json imbriqué qui est publié ou qui a un champ bin), la première ligne > des fichiers llms.txt et la description About de GitHub, comparés sans tenir compte de la casse, de la ponctuation, des URL et d’un « <name>: » au début. Points selon le nombre de formulations différentes : ${TAGLINE_POINTS_BY_DISTINCT.map(decimal).join(" ; ")}.`,
		],
		[
			"Une seule orthographe du nom",
			"Le premier mot du H1 est le nom. Les autres façons de l’écrire en majuscules et minuscules dans le texte du README (FLISK, FLisk pour Flisk) sont listées avec leur première ligne ; le code, les cibles des liens, les URL, les chemins et les emplois tout en minuscules (la commande) sont laissés de côté.",
		],
		[
			"Le site web commence par la commande du README",
			"La première commande <name> <subcommand> du démarrage rapide du README (flisk project), comparée à la première que montrent les éléments <pre> et <code> du site web (flisk import) ; à défaut, la première commande qui n’est ni une installation, ni cd, ni mkdir.",
		],
		[
			"Le site web montre la commande d’installation du README",
			"La première commande d’installation du README comparée à celle du site web, sans l’invite $ ni les espaces répétés.",
		],
		[
			"Le titre du site web correspond au README",
			"Le site web est la page d’accueil du dépôt sur GitHub, sinon « homepage » dans package.json, ou l’adresse donnée avec un README collé. Son og:title, son <title> et son premier <h1>, entiers et découpés à |, -, —, · et :, sont comparés au H1 du README après la même normalisation que les accroches ; l’un d’eux doit lui être égal, ou le contenir en entier (ou y être contenu) quand les deux ont au moins trois mots.",
		],
		[
			"La description du site web correspond à la présentation du README",
			`Les mots clés de la meta description du site web (ou og:description), comparés à ceux de la présentation du README : le H1 et le texte qui le suit jusqu’à la première section ou au premier bloc de code, ${README_PITCH_WORDS} mots au plus. Les mots clés ont au moins trois lettres, sans les mots vides ni les noms du projet. Si ${Math.round(WEBSITE_PITCH_MIN_OVERLAP * 100)} % de ceux du site web sont dans le README, tous les points sont acquis ; en dessous, une partie. Seules les adresses publiques en http et https sont lues, avec ${MAX_REDIRECTS} redirections au plus.`,
		],
	],
	thresholdsHeading: "Seuils et points",
	constant: "Constante",
	value: "Valeur",
	weightsHeading: "Poids des sections par type de projet",
	weights: { 3: "indispensable", 2: "recommandée", 1: "appréciée" },
	weightsFormula: (points) =>
		`Les points d’une section sont ${points} × son poids ÷ le poids total du type.`,
	section: "Section",
	sections: {
		overview: "Présentation",
		features: "Fonctionnalités principales",
		prerequisites: "Prérequis",
		installation: "Installation",
		usage: "Utilisation ou commandes",
		configuration: "Configuration",
		examples: "Exemples",
		troubleshooting: "Dépannage",
		roadmap: "Feuille de route",
		contributing: "Contribuer",
		license: "Licence",
	},
	synonymsHeading: "Synonymes",
	typeHeading: "Type de projet",
	typeTextHtml:
		"D’abord d’après package.json (« bin » : outil CLI ; Next.js, Nuxt, SvelteKit, Remix ou Astro, ou un framework front-end avec un framework serveur : application full-stack ; Express, Fastify, Hono, Koa ou NestJS seul : API backend ; « main » ou « exports » : bibliothèque), puis pyproject.toml, Cargo.toml et go.mod, puis un fichier Compose (application). Dans un README collé, il cherche des indices, comme <code>npm install -g</code> pour un outil CLI ou <code>GET /users</code> pour une API ; sans indice, le README est noté comme celui d’un outil CLI. La page de résultat permet d’en choisir un autre.",
	gradesHeading: "Niveaux",
	patternsHeading: "Motifs",
	installPattern: "Commande d’installation",
	badgePattern: "Badge",
	shellsHeading: "Langages shell",
	jargonHeading: "Mots d’infrastructure",
	jargonText: "Listés avec leur nombre d’emplois, sans effet sur la note :",
	aboutCrumb: "À propos",
	aboutTitle: "À propos et FAQ",
	aboutHeading: `À propos de ${SITE.name}`,
	aboutDescription: `Comment ${SITE.name} fonctionne, ce qu’il lit et conserve, et comment l’appeler depuis du code ou un assistant IA.`,
	questions: "Questions",
	assistantHeading: "L’utiliser depuis un assistant IA",
};
