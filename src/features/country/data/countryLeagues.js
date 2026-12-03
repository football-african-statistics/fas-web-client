/**
 * Ligas nacionales reales de los 54 países africanos y sus equipos, mientras
 * el backend completa la información (competiciones y equipos por país).
 *
 * Fuente: Wikipedia (artículo de cada liga o de su temporada), consultada el
 * 2026-10-04. `season` es la temporada a la que corresponde la lista de equipos
 * en la fuente: en varias ligas pequeñas Wikipedia solo tiene listas antiguas,
 * por eso la UI la muestra junto a cada liga. `city: null` = la fuente no la
 * indica. `group` = grupo/conferencia cuando la liga se juega así.
 *
 * Forma: { [ISO]: { leagues: [{ id, tier, name, sponsorName?, season, noteKey?,
 *   teams: [[nombre, ciudad, grupo?]] }], source } }
 * La 2.ª división está en todos los países, solo con su nombre (`teams: []`);
 * su listado queda pendiente. Si ninguna fuente da su nombre, se muestra
 * "Segunda división" traducido (`nameKey`, ver leagueLabel).
 */

import WOMEN_RAW from "../../women/data/womenLeagues.json" with { type: "json" };
import IDENTITY from "./clubIdentity.json" with { type: "json" };
import { apiLeaguesOf, apiStoreVersion } from "../../apiData/data/apiRegistry.js";

const wiki = (title) => `https://en.wikipedia.org/wiki/${title}`;

const d1 = (iso, name, season, teams, extra = {}) => ({ id: `${iso.toLowerCase()}-d1`, tier: 1, name, season, teams, ...extra });
// Sin nombre en ninguna fuente: nombre genérico traducido (`nameKey`); ver leagueLabel().
const d2 = (iso, name = null) => ({ id: `${iso.toLowerCase()}-d2`, tier: 2, name: name ?? "Second Division", ...(name ? {} : { nameKey: "pages.country.secondDivision" }), season: null, teams: [] });

export const COUNTRY_LEAGUES = {
  DZ: {
    source: wiki("Algerian_Ligue_Professionnelle_1"),
    leagues: [
      d1("DZ", "Ligue Professionnelle 1", "2026–27", [
        ["ASO Chlef", "Chlef"], ["CR Belouizdad", "Algiers"], ["CR Témouchent", "Aïn Témouchent"],
        ["CS Constantine", "Constantine"], ["ES Ben Aknoun", "Algiers"], ["ES Sétif", "Sétif"],
        ["JS El Biar", "El Biar"], ["JS Kabylie", "Tizi Ouzou"], ["JS Saoura", "Béchar"],
        ["MB Rouissat", "Rouissat"], ["MC Alger", "Algiers"], ["MC Oran", "Oran"],
        ["Olympique Akbou", "Akbou"], ["US Biskra", "Biskra"], ["USM Alger", "Algiers"], ["USM Khenchela", "Khenchela"],
      ], { sponsorName: "Ligue Professionnelle 1 Mobilis" }),
      d2("DZ", "Ligue 2"),
    ],
  },
  AO: {
    source: wiki("2025%E2%80%9326_Girabola"),
    leagues: [
      d1("AO", "Girabola", "2025–26", [
        ["Petro de Luanda", "Luanda"], ["Wiliete SC", "Benguela"], ["Primeiro de Agosto", "Luanda"],
        ["C.D. Huíla", "Lubango"], ["Bravos do Maquis", "Luena"], ["Kabuscorp FC", "Luanda"],
        ["Interclube", "Luanda"], ["Lunda Sul", "Saurimo"], ["1° de Maio", "Benguela"],
        ["Sagrada Esperança", "Dundo"], ["São Salvador do Kongo", "M'Banza Kongo"], ["Académica do Lobito", "Lobito"],
        ["Recreativo do Libolo", "Calulo"], ["Luanda City", "Luanda"], ["Redonda FC", "Bengo"], ["Guelson FC", "Kilamba Kiaxi"],
      ], { sponsorName: "Girabola ZAP" }),
      d2("AO", "Segundona"),
    ],
  },
  BJ: {
    source: wiki("Benin_Premier_League"),
    leagues: [
      d1("BJ", "Championnat National du Bénin", "2021–22", [
        ["Béké FC", "Bembèrèkè", "A"], ["Buffles du Borgou", "Parakou", "A"], ["Cavaliers FC", "Nikki", "A"],
        ["Damissa FC", "Nikki", "A"], ["Dynamique Djougou", "Djougou", "A"], ["Dynamo Parakou", "Parakou", "A"],
        ["Real Sport de Parakou", "Parakou", "A"], ["Panthères FC", "Djougou", "A"], ["Takunnin FC", "Kandi", "A"],
        ["Dadje FC", "Aplahoué", "B"], ["Dynamo Abomey", "Abomey", "B"], ["Energie FC", "Sèmè-Kpodji", "B"],
        ["FC Loto", "Sakété", "B"], ["Espoir FC", "Savalou", "B"], ["Hodio FC", "Comè", "B"],
        ["Soleil FC", "Cotonou", "B"], ["Tonnerre d'Abomey", "Bohicon", "B"], ["US Baboni", "Parakou", "B"],
        ["Ajijas Cotonou", "Cotonou", "C"], ["AS Cotonou", "Cotonou", "C"], ["ASPAC FC", "Cotonou", "C"],
        ["AS Police", "Porto-Novo", "C"], ["Coton FC", "Ouidah", "C"], ["Eternel", "Cotonou", "C"],
        ["Requins de l'Atlantique", "Cotonou", "C"], ["Sitatunga FC", "Abomey-Calavi", "C"], ["UPI-ONM FC", "Cotonou", "C"],
        ["AS Dragons de l'Ouémé", "Porto-Novo", "D"], ["AS Sobemap", "Porto-Novo", "D"], ["ASVO FC", "Porto-Novo", "D"],
        ["ASOS", "Porto-Novo", "D"], ["Avrankou Omnisport", "Avrankou", "D"], ["Ayema", "Sèmè-Kpodji", "D"],
        ["Djèffa FC", "Sèmè-Kpodji", "D"], ["JA Cotonou", "Cotonou", "D"], ["JS Pobè", "Pobè", "D"],
      ]),
      d2("BJ", "Benin Second Division"),
    ],
  },
  BW: {
    source: wiki("Botswana_Premier_League"),
    leagues: [
      d1("BW", "Botswana Premier League", "2025–26", [
        ["Black Lions", null], ["Botswana Defence Force XI", null], ["Calendar Star", null], ["Extension Gunners", "Lobatse"],
        ["Gaborone United", "Gaborone"], ["Jwaneng Galaxy", "Jwaneng"], ["Matebele", null], ["Mochudi Centre Chiefs", "Mochudi"],
        ["Morupule Wanderers", null], ["Nico United", null], ["Orapa United", null], ["Police XI", "Otse"],
        ["Santa Green", null], ["Sua Flamingoes", null], ["TAFIC", null], ["Township Rollers", "Gaborone"],
      ], { sponsorName: "FNB Botswana Premiership" }),
      d2("BW", "Debswana First Division (North / South)"),
    ],
  },
  BF: {
    source: wiki("Burkinab%C3%A9_Premier_League"),
    leagues: [
      d1("BF", "Fasofoot Ligue 1", "2021–22", [
        ["AS Koupéla", "Koupéla"], ["AS Douanes", "Ouagadougou"], ["ASEC Koudougou", "Koudougou"],
        ["ASFA Yennenga", "Ouagadougou"], ["ASF Bobo", "Bobo-Dioulasso"], ["AS SONABEL", "Ouagadougou"],
        ["Étoile Filante", "Ouagadougou"], ["Kiko FC", "Bobo-Dioulasso"], ["Majestic", "Pô"],
        ["RC Bobo", "Bobo-Dioulasso"], ["RC Kadiogo", "Kadiogo"], ["Royal FC", "Bobo-Dioulasso"],
        ["Salitas FC", "Ouagadougou"], ["Vitesse FC", "Bobo-Dioulasso"], ["US Forces Armées", "Ouagadougou"],
      ]),
      d2("BF"),
    ],
  },
  BI: {
    source: wiki("Burundi_Ligue_A"),
    leagues: [
      d1("BI", "Burundi Ligue A", "2022–23", [
        ["Le Messager Ngozi", "Ngozi"], ["Musongati", "Gitega"], ["Aigle Noir Makamba", "Makamba"],
        ["BS Dynamik", "Bujumbura"], ["Flambeau du Centre", "Gitega"], ["Vital'O", "Bujumbura"],
        ["Bujumbura City", "Bujumbura"], ["Olympic Star Muyinga", "Muyinga"], ["Rukinzo", "Bujumbura"],
        ["Inter Star", "Bujumbura"], ["Bumamuru", "Buganda"], ["Kayanza United", "Kayanza"],
        ["Athlético New Oil", "Muyinga"], ["Top Junior", "Kayanza"], ["Magara Young Boys", "Buganda"], ["Tigre Noir Ruyigi", "Ruyigi"],
      ], { sponsorName: "Primus Ligue" }),
      d2("BI", "Burundi Ligue B"),
    ],
  },
  CV: {
    source: wiki("Cape_Verdean_Football_Championship"),
    leagues: [
      d1("CV", "Campeonato Nacional de Cabo Verde", "2016–17", [
        ["Onze Unidos", "Maio", "A"], ["FC Ultramarina", "Tarrafal de São Nicolau", "A"], ["Vulcânicos", "Fogo", "A"], ["AJAC da Calheta", "Santiago Norte", "A"],
        ["Académico do Aeroporto", "Sal", "B"], ["Académica Porto Novo", "Santo Antão Sul", "B"], ["CS Mindelense", "São Vicente", "B"], ["Paulense DC", "Santo Antão Norte", "B"],
        ["FC Derby", "São Vicente", "C"], ["Sport Sal Rei", "Boa Vista", "C"], ["Sporting da Brava", "Brava", "C"], ["Sporting Clube da Praia", "Santiago Sul", "C"],
      ], { noteKey: "islandChampions" }),
      d2("CV"),
    ],
  },
  CM: {
    source: wiki("Elite_One"),
    leagues: [
      d1("CM", "Elite One", "2025–26", [
        ["Aigle Royal de la Menoua", "Dschang"], ["Aigle Royal du Moungo", "Nkongsamba"], ["AS Fortuna Mfou", "Mfou"],
        ["Canon Yaoundé", "Yaoundé"], ["Colombe Sportive", "Yaoundé"], ["Coton Sport", "Garoua"],
        ["Dynamo Douala", "Douala"], ["Fauve Azur Elite", "Yaoundé"], ["Gazelle FA", "Garoua"],
        ["Panthère du Ndé", "Bangangté"], ["PWD Bamenda", "Bamenda"], ["Stade Renard", "Melong"],
        ["Unisport du Haut Nkam", "Bafang"], ["Victoria United", "Limbe"],
      ], { sponsorName: "MTN Elite One" }),
      d2("CM", "Elite Two"),
    ],
  },
  CF: {
    source: wiki("Central_African_Republic_League"),
    leagues: [
      d1("CF", "Ligue de Bangui (Super Ligue)", "2023–24", [
        ["Tempête Mocaf", "Bangui"], ["Red Star de Bangui", "Bangui"], ["Olympic Real", "Bangui"],
        ["SCAF Tocages", "Bangui"], ["TP USCA Bangui", "Bangui"], ["DFC8", "Bangui"],
        ["SOS Pius Njawe", null], ["Les Anges de Fatima", "Bangui"], ["AS Gbangré", null],
        ["AS CNSS", null], ["RC3", null], ["ASOPT", null],
      ]),
      d2("CF"),
    ],
  },
  TD: {
    source: wiki("Chad_Premier_League"),
    leagues: [
      d1("TD", "Ligue Nationale de Football (LINAFOOT)", "2025–26", [
        ["Aiglons FC de N'Djamena", "N'Djamena"], ["AS PSI", "N'Djamena"], ["TP Elect Sport", "N'Djamena"],
        ["AS Santé d'Abéché", "Abéché"], ["UDM FC", "Moundou"], ["Espoir FC de Bongor", "Bongor"],
        ["Eland de Derby FC", "Pala"], ["Aiglons FC de Hadjer Lamis", "Massaguet"], ["FC Onape de Doba", "Doba"],
        ["Eléphant FC d'Am Timan", "Am Timan"], ["Foullah Edifice FC", "Moussoro"], ["Scorpion FC de Borkou", "Faya-Largeau"],
      ]),
      d2("TD"),
    ],
  },
  KM: {
    source: wiki("Comoros_Premier_League"),
    leagues: [
      d1("KM", "Comoros Premier League", "2021–22", [
        ["Alizé Fort", "Grande Comore", "Ngazidja"], ["Aventure Club", "Grande Comore", "Ngazidja"], ["Djabal Club", "Iconi", "Ngazidja"],
        ["Élan Club", "Mitsoudjé", "Ngazidja"], ["Étoile des Comores", "Grande Comore", "Ngazidja"], ["FC Malé", "Grande Comore", "Ngazidja"],
        ["Hantsindzi", "Grande Comore", "Ngazidja"], ["JAC Mitsoudjé", "Mitsoudjé", "Ngazidja"], ["Ngaya Club", "Mdé", "Ngazidja"],
        ["US Ntsaoueni", "Grande Comore", "Ngazidja"], ["Volcan Club", "Moroni", "Ngazidja"], ["US Zilimadjou", "Zilimadjou", "Ngazidja"],
        ["Arsenal Mlabanda", "Mohéli", "Mwali"], ["Belle Lumière", "Mohéli", "Mwali"], ["Etoile du Centre", "Mohéli", "Mwali"],
        ["FC Chihouzi", "Mohéli", "Mwali"], ["FCN Espoir", "Mohéli", "Mwali"], ["Fomboni FC", "Fomboni", "Mwali"],
        ["Nouvel Espoir", "Mohéli", "Mwali"], ["Ouragan Club", "Mohéli", "Mwali"],
        ["AS Daoueni", "Anjouan", "Nzwani"], ["Chirazienne OC", "Anjouan", "Nzwani"], ["Etoile d'Or", "Mirontsy", "Nzwani"],
        ["FC Atlético de Mutsamudu", "Mutsamudu", "Nzwani"], ["Gombessa Sport", "Anjouan", "Nzwani"], ["JS Bazimini", "Anjouan", "Nzwani"],
        ["Komorozine de Domoni", "Domoni", "Nzwani"], ["Ngazi Sport", "Anjouan", "Nzwani"], ["Steal Nouvel FC", "Sima", "Nzwani"], ["Yakélé Sport", "Anjouan", "Nzwani"],
      ], { noteKey: "threeIslandLeagues" }),
      d2("KM", "Comoros Second Division"),
    ],
  },
  CG: {
    source: wiki("Congo_Premier_League"),
    leagues: [
      d1("CG", "Ligue 1 (Championnat National)", "2016", [
        ["AC Léopards", "Dolisie"], ["AS Cheminots", "Pointe-Noire"], ["AS Kondzo", "Brazzaville"],
        ["AS Ponténégrine", "Pointe-Noire"], ["CARA Brazzaville", "Brazzaville"], ["CS La Mancha", "Pointe-Noire"],
        ["CSM Diables Noirs", "Brazzaville"], ["Étoile du Congo", "Brazzaville"], ["Inter Club", "Brazzaville"],
        ["Jeunes Fauves", "Dolisie"], ["JS Poto-Poto", "Brazzaville"], ["JS Talangaï", "Brazzaville"],
        ["Kimbonguila Kinkala", null], ["Munisport", "Pointe-Noire"], ["Nico-Nicoyé", "Pointe-Noire"],
        ["Patronage Sainte-Anne", "Brazzaville"], ["Pigeon Vert", null], ["Saint Michel d'Ouenzé", "Brazzaville"],
        ["Tongo FC Jambon", "Brazzaville"], ["V. Club Mokanda", "Pointe-Noire"],
      ], { sponsorName: "Championnat National MTN" }),
      d2("CG"),
    ],
  },
  CD: {
    source: wiki("Linafoot"),
    leagues: [
      d1("CD", "Linafoot Ligue 1", "2025–26", [
        ["TP Mazembe", "Lubumbashi", "A"], ["FC Saint-Éloi Lupopo", "Lubumbashi", "A"], ["CS Don Bosco", "Lubumbashi", "A"],
        ["AS Simba", "Kolwezi", "A"], ["CS Manika", "Kolwezi", "A"], ["FC Tanganyika", "Kalemie", "A"],
        ["FC Lubumbashi Sport", "Lubumbashi", "A"], ["Blessing FC", "Kolwezi", "A"], ["SM Sanga Balende", "Mbuji-Mayi", "A"],
        ["AS Saint-Luc", null, "A"], ["AS Malole", "Kananga", "A"], ["AS New Soger", "Lubumbashi", "A"],
        ["US Tshinkunku", "Kananga", "A"], ["JS Groupe Bazano", "Lubumbashi", "A"], ["FC Tshikas", null, "A"], ["US Panda B52", "Likasi", "A"],
        ["AS Maniema Union", "Kindu", "B"], ["FC Les Aigles du Congo", "Kinshasa", "B"], ["AS Vita Club", "Kinshasa", "B"],
        ["Céleste FC", "Kinshasa", "B"], ["AS Dauphin Noir", "Goma", "B"], ["AF Anges Verts", "Kinshasa", "B"],
        ["AC Rangers", "Kinshasa", "B"], ["FC Étoile du Kivu", "Bukavu", "B"], ["New JAK FC", "Kinshasa", "B"],
        ["FC Renaissance du Congo", "Kinshasa", "B"], ["OC Renaissance du Congo", "Kinshasa", "B"], ["OC Bukavu-Dawa", "Bukavu", "B"],
        ["DC Motema Pembe Imana", "Kinshasa", "B"], ["FC MK", "Kinshasa", "B"], ["AS Martin Pêcheur", "Isiro", "B"],
      ]),
      d2("CD", "Linafoot Ligue 2"),
    ],
  },
  CI: {
    source: wiki("2024%E2%80%9325_Ligue_1_(Ivory_Coast)"),
    leagues: [
      d1("CI", "Ligue 1", "2024–25", [
        ["Stade d'Abidjan", "Abidjan"], ["ASEC Mimosas", "Abidjan"], ["AF Amadou Diallo (AFAD)", "Abidjan"],
        ["FC San Pédro", "San Pédro"], ["Stella Club", "Abidjan"], ["SOA", "Yamoussoukro"],
        ["Bouaké FC", "Bouaké"], ["Mouna", "Akoupé"], ["Zoman", null],
        ["CO Korhogo", "Korhogo"], ["ISCA", null], ["RC Abidjan", "Abidjan"],
        ["SOL FC", "Abidjan"], ["OSA", null], ["LYS Sassandra", "Abidjan"], ["Denguélé", "Odienné"],
      ], { sponsorName: "Ligue 1 LONACI" }),
      d2("CI", "Ligue 2"),
    ],
  },
  DJ: {
    source: wiki("Djibouti_Premier_League"),
    leagues: [
      d1("DJ", "Djibouti Premier League", "2022–23", [
        ["ACS Hayableh/CNSS", "Djibouti"], ["AS Ali Sabieh/Djibouti Télécom", "Ali Sabieh"], ["AS Arta/Solar7", "Arta"],
        ["AS Port", "Djibouti"], ["FC Dikhil/SGDT", "Dikhil"], ["Force Nationale de Police", "Djibouti"],
        ["CF Garde Républicaine/SIAF", "Djibouti"], ["CF Gendarmerie Nationale", "Djibouti"], ["Q5/Nourie Transit", "Djibouti"], ["SDC Group", "Balbala"],
      ]),
      d2("DJ", "Djibouti Division 2"),
    ],
  },
  EG: {
    source: wiki("Egyptian_Premier_League"),
    leagues: [
      d1("EG", "Egyptian Premier League", "2026–27", [
        ["Abou Qir", "Alexandria"], ["Al Ahly", "Cairo"], ["Al-Ittihad", "Alexandria"], ["Al Masry", "Port Said"],
        ["Al Mokawloon Al Arab", "Nasr City"], ["Asyut Petroleum", "Manfalut"], ["Ceramica Cleopatra", "6th of October"],
        ["El Gouna", "El Gouna"], ["El Qanah", "Ismailia"], ["ENPPI", "New Cairo"], ["Ghazl El Mahalla", "El Mahalla El Kubra"],
        ["Modern Future FC", "Mokattam"], ["National Bank", "Agouza"], ["Petrojet", "Suez"], ["Pyramids FC", "New Cairo"],
        ["Smouha", "Alexandria"], ["Tala'ea El Geish", "Al Waili"], ["Wadi Degla", "Zahraa El Maadi"], ["Zamalek", "Mit Okba"], ["ZED FC", "Sheikh Zayed City"],
      ], { sponsorName: "ORA League" }),
      d2("EG", "Egyptian Second Division A"),
    ],
  },
  GQ: {
    source: wiki("Equatoguinean_Primera_Divisi%C3%B3n"),
    leagues: [
      d1("GQ", "Liga Nacional de Fútbol (LIFGE)", "2026–27", [
        ["Atlético Semu", "Malabo", "Insular"], ["Ceiba FC", null, "Insular"], ["Cano Sport", "Malabo", "Insular"],
        ["Deportivo Unidad", "Malabo", "Insular"], ["Estrella Roja", null, "Insular"], ["Leones Vegetarianos", "Malabo", "Insular"],
        ["Real X Balompié", null, "Insular"], ["Recreativo Lampert", null, "Insular"], ["San Pablo de Nsork", null, "Insular"],
        ["Santa María", null, "Insular"], ["Sony Elá Nguema", "Malabo", "Insular"], ["The Panthers", null, "Insular"],
        ["15 de Agosto", null, "Continental"], ["AD Mongomo", null, "Continental"], ["Akonangui", "Ebebiyín", "Continental"],
        ["Atlético Bata", "Bata", "Continental"], ["Deportivo Anoney", null, "Continental"], ["Deportivo Mongomo", "Mongomo", "Continental"],
        ["Deportivo Niefang", null, "Continental"], ["Dragón", "Bata", "Continental"], ["Fundación Bata", "Bata", "Continental"],
        ["Futuro Kings", null, "Continental"], ["Racing de Micomeseng", "Micomeseng", "Continental"], ["Unión Vesper", null, "Continental"],
      ]),
      d2("GQ", "Segunda División"),
    ],
  },
  ER: {
    source: wiki("Eritrean_Premier_League"),
    leagues: [
      d1("ER", "Eritrean Premier League", null, [
        ["Red Sea", "Asmara"], ["Denden", "Asmara"], ["Al Tahrir", "Asmara"], ["Adulis", "Asmara"],
        ["Asmara Brewery", "Asmara"], ["Anseba", "Keren"], ["Hintsa", "Asmara"],
      ], { noteKey: "historicalClubs" }),
      d2("ER"),
    ],
  },
  SZ: {
    source: wiki("2024%E2%80%9325_Premier_League_of_Eswatini"),
    leagues: [
      d1("SZ", "Premier League of Eswatini", "2024–25", [
        ["Nsingizini Hotspurs", null], ["Royal Leopards", null], ["Young Buffaloes", null], ["Green Mamba", null],
        ["Moneni Pirates", null], ["Mbabane Swallows", "Mbabane"], ["Illovo", null], ["Mbabane Highlanders", "Mbabane"],
        ["Ezulwini United", null], ["Manzini Sea Birds", "Manzini"], ["Sisonkhe", null], ["Rangers", null],
        ["Sidvwashini United", null], ["Madlenya", null],
      ], { sponsorName: "MTN Premier League" }),
      d2("SZ", "National First Division"),
    ],
  },
  ET: {
    source: wiki("Ethiopian_Premier_League"),
    leagues: [
      d1("ET", "Ethiopian Premier League", "2022–23", [
        ["Adama City", "Adama"], ["Legetafo Legedadi", "Addis Ababa"], ["Arba Minch", "Arba Minch"],
        ["Bahir Dar Kenema", "Bahir Dar"], ["Dire Dawa City", "Dire Dawa"], ["Ethiopian Coffee", "Addis Ababa"],
        ["Fasil Kenema", "Gondar"], ["Hadiya Hossana", "Hossana"], ["Hawassa City", "Hawassa"],
        ["Ethiopian Insurance", "Addis Ababa"], ["Defence Force (Mekelakeya)", "Addis Ababa"], ["Saint George", "Addis Ababa"],
        ["Ethio Electric", "Addis Ababa"], ["Sidama Coffee", "Hawassa"], ["Wolaitta Dicha", "Wolaita Sodo"], ["Wolkite City", "Wolkite"],
      ], { sponsorName: "CBE Ethiopian Premier League" }),
      d2("ET", "Ethiopian Higher League"),
    ],
  },
  GA: {
    source: wiki("Gabon_Championnat_National_D1"),
    leagues: [
      d1("GA", "Championnat National D1", "2025–26", [
        ["AS Mangasport", "Moanda"], ["AS Stade Mandji", "Port-Gentil"], ["Ogooué FC", "Franceville"],
        ["Oyem AC", "Oyem"], ["AO Centre Mbérie Sportif", "Libreville"], ["FC 105", "Owendo"],
        ["Vautour Club", "Libreville"], ["US Oyem", "Oyem"], ["Stade Migovéen", "Lambaréné"],
        ["Lambaréné AC", "Lambaréné"], ["AS Lozo-Sport", "Lastoursville"], ["US Bitam", "Bitam"],
        ["AO Bouenguidi Sports", "Koulamoutou"], ["AS Dikaki", "Fougamou"],
      ]),
      d2("GA", "Championnat National D2"),
    ],
  },
  GM: {
    source: wiki("GFA_League_First_Division"),
    leagues: [
      d1("GM", "GFF League First Division", "2021–22", [
        ["Armed Forces", "Banjul"], ["Banjul United", "Banjul"], ["Brikama United", "Brikama"], ["Elite United", "Banjul"],
        ["Falcons FC", "Abuko"], ["Fortune FC", "Farato"], ["Gambia Ports Authority", "Banjul"], ["GAMTEL", "Banjul"],
        ["Hawks", "Banjul"], ["Marimoo", "Banjul"], ["Real de Banjul", "Banjul"], ["Samger", "Kanifing"],
        ["Steve Biko", "Bakau"], ["Team Rhino", "Banjul"], ["Waa Banjul", "Banjul"], ["Wallidan", "Bakau"],
      ]),
      d2("GM", "GFF League Second Division"),
    ],
  },
  GH: {
    source: wiki("Ghana_Premier_League"),
    leagues: [
      d1("GH", "Ghana Premier League", "2026–27", [
        ["Hearts of Oak", "Accra"], ["Aduana FC", "Dormaa Ahenkro"], ["Asante Kotoko", "Kumasi"],
        ["Ashanti Gold SC 04", "Obuasi"], ["Bechem United", "Bechem"], ["Bibiani Gold Stars", "Bibiani"],
        ["Berekum Chelsea", "Berekum"], ["Debibi United", null], ["Dreams FC", null],
        ["Heart of Lions", null], ["Holy Stars", null], ["Karela United", null],
        ["Medeama", "Tarkwa"], ["Port City FC", null], ["Samartex", "Tarkwa"],
        ["Swedru All Blacks", null], ["Vision FC", null], ["Young Apostles", null],
      ]),
      d2("GH", "Division One League"),
    ],
  },
  GN: {
    source: wiki("Guin%C3%A9e_Championnat_National"),
    leagues: [
      d1("GN", "Ligue 1 Pro", "2021–22", [
        ["Horoya AC", "Conakry"], ["Académie SOAR", "Ratoma"], ["Milo FC", "Kankan"], ["AS Ashanti Golden Boys", "Siguiri"],
        ["CI Kamsar", "Kamsar"], ["Wakriya AC", "Boké"], ["Hafia FC", "Conakry"], ["AS Kaloum", "Conakry"],
        ["FC Séquence", "Dixinn"], ["Fello Star", "Labé"], ["Satellite FC", "Conakry"], ["Flamme Olympique FC", "Conakry"],
        ["Elephant de Coleah", "Conakry"], ["Loubha Télimélé FC", "Télimélé"],
      ], { sponsorName: "Power Malt Ligue 1 Pro" }),
      d2("GN"),
    ],
  },
  GW: {
    source: wiki("Campeonato_Nacional_da_Guin%C3%A9-Bissau"),
    leagues: [
      d1("GW", "Campeonato Nacional da Guiné-Bissau", "2020", [
        ["AC de Bissorã", "Bissorã"], ["AFC Nhacra", "Nhacra"], ["Binar FC", "Binar"], ["CF Os Balantas", "Mansôa"],
        ["Cumpelum FC", "Bissau"], ["Cuntum FC", "Cuntum"], ["FC Canchungo", "Canchungo"], ["FC Sonaco", "Sonaco"],
        ["Flamengo FC", "Pefine"], ["Lagartos FC", "Bambadinca"], ["Massaf FC", "Cacine"], ["Pelundo FC", "Pelundo"],
        ["SC Portos de Bissau", "Bissau"], ["Sport Bissau e Benfica", "Bissau"], ["Sporting Clube de Bafatá", "Bafatá"],
        ["Sporting Clube de Bissau", "Bissau"], ["União Desportiva Internacional", "Bissau"],
      ]),
      d2("GW"),
    ],
  },
  KE: {
    source: wiki("Kenyan_Premier_League"),
    leagues: [
      d1("KE", "Kenyan Premier League", "2024–25", [
        ["A.F.C. Leopards", null], ["Bandari", null], ["Bidco United", null], ["Gor Mahia", null],
        ["Kakamega Homeboyz", null], ["Kariobangi Sharks", null], ["Kenya Commercial Bank", null], ["Kenya Police", null],
        ["Mara Sugar", null], ["Mathare United", null], ["Murang'a SEAL", null], ["Nairobi City Stars", null],
        ["Posta Rangers", null], ["Shabana", null], ["Sofapaka", null], ["Talanta", null], ["Tusker", null], ["Ulinzi Stars", null],
      ], { sponsorName: "SportPesa League" }),
      d2("KE", "National Super League"),
    ],
  },
  LS: {
    source: wiki("2024%E2%80%9325_Lesotho_Premier_League"),
    leagues: [
      d1("LS", "Lesotho Premier League", "2024–25", [
        ["Lioli", "Teyateyaneng"], ["Matlama", "Maseru"], ["LDF", "Maseru"], ["Bantu", "Mafeteng"],
        ["LCS", "Maseru"], ["Lijabatho", "Morija"], ["LMPS", "Maseru"], ["Lifofane", "Butha-Buthe"],
        ["Majantja", "Mohale's Hoek"], ["Linare", "Hlotse"], ["Manonyane", "Maseru"], ["Machokha", null],
        ["Limkokwing University", "Maseru"], ["Liphakoe", "Quthing"], ["ACE Maseru", "Maseru"], ["Mzamane", null],
      ], { sponsorName: "Vodacom Premier League" }),
      d2("LS", "A Division"),
    ],
  },
  LR: {
    source: wiki("Liberian_First_Division"),
    leagues: [
      d1("LR", "LFA First Division", "2024–25", [
        ["FC Bea Mountain", "Robertsport"], ["Black Man Warrior", "Monrovia"], ["Discoveries SA", "Gardnersville"],
        ["Freeport FC", "Monrovia"], ["Global Pharma", "Monrovia"], ["Heaven Eleven", "Yekepa"],
        ["Invincible Eleven", "Monrovia"], ["FC Kallon-Liberia", "Paynesville"], ["LISCR FC", "Monrovia"],
        ["LPRC Oilers", "Monrovia"], ["Mighty Barrolle", "Monrovia"], ["Paynesville FC", "Paynesville"],
        ["Shaita FC", "Careysburg"], ["Watanga FC", "Paynesville"],
      ], { sponsorName: "Orange First Division" }),
      d2("LR", "LFA Second Division"),
    ],
  },
  LY: {
    source: wiki("Libyan_Premier_League"),
    leagues: [
      d1("LY", "Libyan Premier League", "2023–24", [
        ["Al-Ahly Benghazi", "Benghazi", "1"], ["Al-Hilal", "Benghazi", "1"], ["Al-Sadaqa", "Shahhat", "1"],
        ["Al-Ta'awon", "Ajdabiya", "1"], ["Al-Akhdar", "Bayda", "1"], ["Al Nasr", "Benghazi", "1"],
        ["Al-Suqoor", "Tobruk", "1"], ["Al-Tahaddy", "Benghazi", "1"], ["Al-Morouj", "Marj", "1"], ["Al-Anwar", "Al-Abyar", "1"],
        ["Abu Salem", "Tripoli", "2"], ["Al-Ahli Tripoli", "Tripoli", "2"], ["Al-Ittihad", "Tripoli", "2"],
        ["Al-Khums", "Al Khums", "2"], ["Al-Madina", "Tripoli", "2"], ["Al-Ittihad Misrata", "Misrata", "2"],
        ["Al-Bashayr", "Misrata", "2"], ["Asaria", "Zawiya", "2"], ["Asswehly", "Misrata", "2"],
        ["Olympic Azzaweya", "Zawiya", "2"], ["Libyan Stadium", "Tripoli", "2"],
      ]),
      d2("LY", "Libyan First Division"),
    ],
  },
  MG: {
    source: wiki("THB_Champions_League"),
    leagues: [
      d1("MG", "Championnat National Division 1 (PFL)", "2022–23", [
        ["Fosa Juniors FC", "Mahajanga", "Norte"], ["COSFA", "Antananarivo", "Norte"], ["AS Fanalamanga", "Alaotra-Mangoro", "Norte"],
        ["AJESAIA", "Itaosy", "Norte"], ["USCA Foot", "Antananarivo", "Norte"], ["TFFC", "Tsaramandroso", "Norte"],
        ["Tia Kitra FC", "Toamasina", "Norte"], ["AS Ambondrona", "Diana", "Norte"],
        ["CFFA", "Andoharanofotsy", "Sur"], ["ASSM Elgeco Plus", "Analamanga", "Sur"], ["ASJFC Capricorne", "Atsimo-Andrefana", "Sur"],
        ["Mama FCA", "Ilakaka", "Sur"], ["Disciples FC", "Antsirabe", "Sur"], ["Zanakala FC", "Fianarantsoa", "Sur"],
        ["JET Kintana", "Antananarivo", "Sur"], ["DATO FC", "Farafangana", "Sur"], ["3FB Toliara", "Toliara", "Sur"],
      ], { sponsorName: "Coca-Cola Pureplay Football League" }),
      d2("MG"),
    ],
  },
  MW: {
    source: wiki("Super_League_of_Malawi"),
    leagues: [
      d1("MW", "Super League of Malawi", "2023", [
        ["Ekhaya FC", "Blantyre"], ["Blue Eagles", "Lilongwe"], ["Chitipa United", "Karonga"], ["Civil Service United", "Lilongwe"],
        ["Dedza Dynamos", "Dedza"], ["Mzuzu City Hammers", "Mzuzu"], ["CRECK Sporting", "Lilongwe"], ["Kamuzu Barracks", "Lilongwe"],
        ["Karonga United", "Karonga"], ["MAFCO", "Nkhotakota"], ["Mighty Tigers", "Nchalo"], ["Mighty Wanderers", "Blantyre"],
        ["Moyale Barracks", "Mzuzu"], ["Nyasa Big Bullets", "Blantyre"], ["Songwe United", "Karonga"], ["Silver Strikers", "Lilongwe"],
      ], { sponsorName: "FDH Bank Premiership" }),
      d2("MW", "Ligas regionales (Norte, Centro, Sur)"),
    ],
  },
  ML: {
    source: wiki("Malian_Premi%C3%A8re_Division"),
    leagues: [
      d1("ML", "Ligue 1 Mali", "2021–22", [
        ["Afrique Élite", "Bamako"], ["AS Bakaridjan", "Ségou"], ["AS Black Stars", "Bamako"], ["AS Douanes", "Sikasso"],
        ["AS Korofina", "Bamako"], ["AS Olympique de Messira", "Bamako"], ["AS Police", "Bamako"], ["AS Real Bamako", "Bamako"],
        ["CO Bamako", "Bamako"], ["CS Duguwolofila", "Koulikoro"], ["Djoliba AC", "Bamako"], ["LC Bamako", "Bamako"],
        ["Stade Malien", "Bamako"], ["AS Onze Créateurs", "Bamako"], ["US Bougouba", "Bougouba"], ["USC Kita", "Kita"],
        ["USFAS Bamako", "Bamako"], ["Yeelen Olympique", "Bamako"],
      ], { sponsorName: "Ligue 1 Orange Mali" }),
      d2("ML"),
    ],
  },
  MR: {
    source: wiki("Super_D1"),
    leagues: [
      d1("MR", "Super D1", "2025–26", [
        ["Al Hilal", "Omdurman"], ["Al Merrikh", "Omdurman"], ["AS Douanes", "Nouakchott"], ["AS Garde Nationale", "Nouakchott"],
        ["AS Pompier", "Nouakchott"], ["ASC GENDRIM", "Nouakchott"], ["ASC Ksar", "Nouakchott"], ["ASC SNIM", "Nouadhibou"],
        ["ASC Toulde", "Kaédi"], ["Chemal FC", "Nouakchott"], ["FC Nouadhibou", "Nouadhibou"], ["FC N'Zidane", "Atar"],
        ["FC Tevragh-Zeina", "Nouakchott"], ["Inter Nouakchott", "Nouakchott"], ["Kaédi FC", "Kaédi"], ["Nouakchott Kings", "Nouakchott"],
      ], { noteKey: "sudanGuests" }),
      d2("MR", "Mauritanian 2nd Division"),
    ],
  },
  MU: {
    source: wiki("Mauritian_League"),
    leagues: [
      d1("MU", "Mauritian Premier League", "2025–26", [
        ["ASPL 2000", "Port-Louis"], ["AS Vacoas-Phoenix", "Vacoas"], ["Cercle de Joachim", "Curepipe"],
        ["Chebel Citizens", "Chebel"], ["Rivière du Rempart", "Rivière du Rempart"], ["Beau Bassin-Rose Hill", "Beau Bassin-Rose Hill"],
        ["Pamplemousses", "Pamplemousses"], ["PAS Mates", "Pointe-aux-Sables"], ["Petite Rivière Noire", "Petite Rivière Noire"], ["La Cure Waves", "Port-Louis"],
      ]),
      d2("MU", "Mauritian National Division One"),
    ],
  },
  MA: {
    source: wiki("Botola"),
    leagues: [
      d1("MA", "Botola Pro", "2025–26", [
        ["US Yacoub El Mansour", "Rabat"], ["COD Meknès", "Meknes"], ["DH El-Jadida", "El Jadida"], ["AS FAR", "Rabat"],
        ["FUS Rabat", "Rabat"], ["HUS Agadir", "Agadir"], ["IR Tangier", "Tangier"], ["MAS", "Fez"],
        ["Olympique Dcheira", "Dcheira El Jihadia"], ["OC Safi", "Safi"], ["Raja CA", "Casablanca"], ["RCA Zemamra", "Zemamra"],
        ["RS Berkane", "Berkane"], ["KAC Marrakech", "Marrakesh"], ["UTS Rabat", "Rabat"], ["Wydad AC", "Casablanca"],
      ], { sponsorName: "Botola Pro Inwi" }),
      d2("MA", "Botola Pro 2"),
    ],
  },
  MZ: {
    source: wiki("Mo%C3%A7ambola"),
    leagues: [
      d1("MZ", "Moçambola", "2022", [
        ["Black Bulls", null], ["Costa do Sol", "Maputo"], ["AD Vilankulos", "Vilankulos"], ["Incomati Xinavane", "Xinavane"],
        ["Ferroviário da Beira", "Beira"], ["Ferroviário de Lichinga", "Lichinga"], ["Ferroviário de Maputo", "Maputo"], ["Ferroviário de Nacala", "Nacala"],
        ["Ferroviário de Nampula", "Nampula"], ["Liga Desportiva de Maputo", "Maputo"], ["Matchedje", "Mocuba"], ["UD Songo", "Songo"],
      ]),
      d2("MZ", "Segunda Divisão"),
    ],
  },
  NA: {
    source: wiki("Namibia_Premiership"),
    leagues: [
      d1("NA", "Namibia Premiership", "2024–25", [
        ["African Stars", "Windhoek"], ["Blue Boys", "Swakopmund"], ["Blue Waters", "Walvis Bay"], ["Bucks Buccaneers", "Windhoek"],
        ["Eeshoke Chula Chula", "Oshikango"], ["Cuca Tops", "Rundu"], ["Julinho Sporting", "Rundu"], ["Khomas NAMPOL", "Windhoek"],
        ["KK Palace", "Ondangwa"], ["Mighty Gunners", "Otjiwarongo"], ["Okahandja United", "Okahandja"], ["Ongos SC", "Windhoek"],
        ["United Africa Tigers", "Windhoek"], ["UNAM", "Windhoek"], ["Young Africans", "Gobabis"], ["Young Brazilians", "Karasburg"],
      ], { sponsorName: "Debmarine Namibia Premiership" }),
      d2("NA", "First Division"),
    ],
  },
  NE: {
    source: wiki("Niger_Premier_League"),
    leagues: [
      d1("NE", "Super Ligue", "2021–22", [
        ["Akokana FC", "Arlit"], ["AS Douanes", "Niamey"], ["AS Forces Armées", "Niamey"], ["AS GNN", "Niamey"],
        ["AS Police", "Niamey"], ["AS SONIDEP", "Niamey"], ["ASN Nigelec", "Niamey"], ["Espoir FC", "Zinder"],
        ["JS Tahoua", "Tahoua"], ["Olympic Niamey", "Niamey"], ["RC Boukoki", "Niamey"], ["Sahel SC", "Niamey"],
        ["Urana FC", "Arlit"], ["US Gendarmerie Nationale", "Niamey"],
      ]),
      d2("NE", "Ligue Nationale"),
    ],
  },
  NG: {
    source: wiki("2025%E2%80%9326_Nigeria_Premier_Football_League"),
    leagues: [
      d1("NG", "Nigeria Premier Football League (NPFL)", "2025–26", [
        ["Abia Warriors", "Umuahia"], ["Barau", "Dambatta"], ["Bayelsa United", "Yenagoa"], ["Bendel Insurance", "Benin City"],
        ["El-Kanemi Warriors", "Maiduguri"], ["Enugu Rangers", "Enugu"], ["Enyimba", "Aba"], ["Ikorodu City", "Ikorodu"],
        ["Kano Pillars", "Kano"], ["Katsina United", "Katsina"], ["Kun Khalifat", "Owerri"], ["Kwara United", "Ilorin"],
        ["Nasarawa United", "Lafia"], ["Niger Tornadoes", "Minna"], ["Plateau United", "Jos"], ["Remo Stars", "Ikenne"],
        ["Rivers United", "Port Harcourt"], ["Shooting Stars", "Ibadan"], ["Warri Wolves", "Warri"], ["Wikki Tourists", "Bauchi"],
      ]),
      d2("NG", "Nigeria National League (NNL)"),
    ],
  },
  RW: {
    source: wiki("Rwanda_Premier_League"),
    leagues: [
      d1("RW", "Rwanda Premier League", "2025–26", [
        ["Amagaju", "Nyamagabe"], ["APR", "Kigali"], ["AS Kigali", "Kigali"], ["AS Muhanga", "Muhanga"],
        ["Bugesera", "Nyamata"], ["Etincelles", "Gisenyi"], ["Gasogi United", "Kigali"], ["Gorilla", "Kigali"],
        ["Gicumbi", "Byumba"], ["Kiyovu Sports", "Kigali"], ["Marines", "Gisenyi"], ["Mukura Victory", "Butare"],
        ["Musanze", "Ruhengeri"], ["Police", "Kigali"], ["Rayon Sports", "Nyanza"], ["Rutsiro", "Rutsiro"],
      ]),
      d2("RW", "Rwandan Second Division"),
    ],
  },
  ST: {
    source: wiki("S%C3%A3o_Tom%C3%A9_and_Pr%C3%ADncipe_Championship"),
    leagues: [
      d1("ST", "Campeonato Nacional", "2021–22", [
        ["Agrosport", "Monte Café", "São Tomé"], ["Aliança Nacional", "Água Izé", "São Tomé"], ["Caixão Grande", "Caixão Grande", "São Tomé"],
        ["Guadalupe", "Guadalupe", "São Tomé"], ["Militar 6 de Setembro", "São Tomé", "São Tomé"], ["Palmar Lusitano", "Água Porca", "São Tomé"],
        ["Sporting Praia Cruz", "São Tomé", "São Tomé"], ["Sporting São Tomé", "São Tomé", "São Tomé"], ["Trindade", "Trindade", "São Tomé"],
        ["UD Correia", "Correia", "São Tomé"], ["UDRA", "Ribeira Peixe", "São Tomé"], ["Vitória", "Riboque", "São Tomé"],
        ["1º de Maio", "Santo António", "Príncipe"], ["Operário", "Santo António", "Príncipe"], ["Porto Real", "Porto Real", "Príncipe"],
        ["Sporting Príncipe", "Santo António", "Príncipe"], ["Sundy", "Sundi", "Príncipe"], ["UDAPB", "Picão e Belo Monte", "Príncipe"],
      ], { noteKey: "islandLeaguesFinal" }),
      d2("ST"),
    ],
  },
  SN: {
    source: wiki("Senegal_Ligue_1"),
    leagues: [
      d1("SN", "Ligue 1", "2025–26", [
        ["AJEL de Rufisque", "Rufisque"], ["Cambérène", null], ["Casa Sports", "Ziguinchor"], ["Dakar Sacré-Cœur", "Dakar"],
        ["Génération Foot", "Rufisque"], ["Gorée", "Dakar"], ["Guédiawaye", "Guédiawaye"], ["HLM", null],
        ["Jaraaf", "Dakar"], ["Linguère", "Saint-Louis"], ["Ouakam", "Dakar"], ["Pikine", "Pikine"],
        ["SONACOS", "Diourbel"], ["Stade de Mbour", "Mbour"], ["Teungueth", "Rufisque"], ["Wally Daan", null],
      ]),
      d2("SN", "Ligue 2"),
    ],
  },
  SC: {
    source: wiki("Seychelles_Premier_League"),
    leagues: [
      d1("SC", "Seychelles Premier League", "2023–24", [
        ["Saint Louis Suns United", "Victoria"], ["Foresters FC", "Mont Fleuri"], ["Light Stars FC", "Grande Anse"],
        ["La Passe FC", "La Passe"], ["Saint Michel FC", "Anse-aux-Pins"], ["Côte d'Or FC", "Praslin"],
        ["Anse Réunion FC", "Anse Réunion"], ["PTL Bazar Brothers", null], ["Northern Dynamo", null], ["Defence Forces FC", null],
      ], { sponsorName: "Absa Premier League" }),
      d2("SC", "Seychelles Championship League"),
    ],
  },
  SL: {
    source: wiki("Sierra_Leone_National_Premier_League"),
    leagues: [
      d1("SL", "Sierra Leone National Premier League", "2024–25", [
        ["Abacha City", "Freetown"], ["Bai Bureh Warriors", "Port Loko"], ["Bhantal FC", "Freetown"], ["Bo Rangers", "Bo"],
        ["Bullum Stars", "Lungi"], ["Diamond Stars", "Koidu"], ["East End Lions", "Freetown"], ["Freetown City FC", "Freetown"],
        ["Kamboi Eagles", "Kenema"], ["Kallon FC", "Freetown"], ["Luawa FC", "Freetown"], ["Mighty Blackpool", "Freetown"],
        ["SLIFA", "Freetown"], ["Old Edwardians", "Freetown"], ["Ports Authority", "Freetown"], ["Star Sports", "Freetown"],
        ["Wilberforce Strikers", "Freetown"], ["Wusum Stars", "Makeni"],
      ]),
      d2("SL", "National First Division"),
    ],
  },
  SO: {
    source: wiki("Somali_First_Division"),
    leagues: [
      d1("SO", "Somali National League", "2024–25", [
        ["Mogadishu City", "Mogadishu"], ["Dekedaha", "Mogadishu"], ["Gaadiidka", "Mogadishu"], ["Heegan", "Mogadishu"],
        ["Horseed FC", null], ["Raadsan SC", "Mogadishu"], ["Jeenyo United", "Mogadishu"], ["Gasko FC", "Mogadishu"],
        ["Elman SC", "Mogadishu"], ["KIGS SC", "Mogadishu"], ["Madbacada FC", "Mogadishu"], ["Badbaado FC", "Mogadishu"],
      ]),
      d2("SO", "Somali Second Division"),
    ],
  },
  ZA: {
    source: wiki("South_African_Premiership"),
    leagues: [
      d1("ZA", "Betway Premiership", "2026–27", [
        ["Kaizer Chiefs", "Johannesburg"], ["Mamelodi Sundowns", "Pretoria"], ["Orlando Pirates", "Johannesburg"],
        ["Lamontville Golden Arrows", "Durban"], ["AmaZulu", "Durban"], ["Chippa United", "Gqeberha"],
        ["Polokwane City", "Polokwane"], ["Stellenbosch", "Stellenbosch"], ["TS Galaxy", "Soweto"],
        ["Sekhukhune", "Limpopo"], ["Marumo Gallants", "Limpopo"], ["Richards Bay", "Richards Bay"],
        ["Siwelele", "Eastern Cape"], ["Kruger United", "Mpumalanga"], ["Milford", null], ["Durban City", "Durban"],
      ]),
      d2("ZA", "Motsepe Foundation Championship"),
    ],
  },
  SS: {
    source: wiki("South_Sudan_Premier_League"),
    leagues: [
      d1("SS", "South Sudan Premier League", "2024–25", [
        ["Kator", "Juba"], ["Jamus", "Juba"], ["Al-Malakai", "Juba"], ["Bentiu City", "Bentiu"],
        ["El-Merriekh", "Bentiu"], ["Salaam Aweil", "Aweil"], ["Wajuma", "Aweil"], ["Al-Hilal", "Wau"],
        ["Koryom", "Bor"], ["Nile City", "Yambio"], ["Young Stars", "Torit"], ["Lion Hunters", "Yei"],
        ["Olympics", "Renk"], ["Holy Family", "Rumbek"],
      ], { sponsorName: "MTN South Sudan Premier League" }),
      d2("SS", "South Sudan National League"),
    ],
  },
  SD: {
    source: wiki("Sudan_Premier_League"),
    leagues: [
      d1("SD", "Sudan Premier League", "2026–27", [
        ["Al-Merrikh", "Omdurman"], ["Al-Ahli Wad Madani", "Wad Madani"], ["Al Mirghani", "Kassala"], ["Al Ahli Khartoum", "Khartoum"],
        ["Al-Hilal", "Omdurman"], ["Hilal Alsahil", "Port Sudan"], ["Al-Hilal Al-Managel", "Al-Managel"], ["Dabarousa", "Halfa Al-Jadida"],
        ["Kober", "Bahri"], ["Al-Naser", "Omdurman"], ["Al-Falah", "Atbara"], ["Alamal Atbara", "Atbara"],
        ["Al-Merrikh Al-Obeid", "Al-Obeid"], ["Al-Merreikh Al-Thagher", "Port Sudan"], ["Al Rabita Kosti", "Kosti"], ["Al-Hilal Al-Fasher", "Al-Fasher"],
        ["Al-Ahly Al-Obeid", "Al-Obeid"], ["Al-Hilal Karima", "Karima"], ["Al-Merrikh Kosti", "Kosti"], ["Al Ahly Merowe", "Merowe"],
        ["Al-Gash", "Kassala"], ["Haidoub", "En Nahud"], ["Al-Saham", "Al-Damer"], ["Al-Fajr", "Al-Obeid"],
        ["Om Maghad", "Al Kamlin"], ["Al-Rabita Al-Silaim", "Dongola"], ["Al-Zamala", "Umm Ruwaba"], ["Hay Al Wadi", "Nyala"],
        ["Al-Tagadum", "Port Sudan"], ["Al-Merrikh Khashm Al-Gerba", "Khashm el Girba"], ["Al-Amir Dongola", "Dongola"],
        ["Al-Shabab Al-Managel", "El Manaqil"], ["Al-Shurta", "Al Gadaref"],
      ]),
      d2("SD", "League of Local Associations"),
    ],
  },
  TZ: {
    source: wiki("Tanzanian_Premier_League"),
    leagues: [
      d1("TZ", "Ligi Kuu Tanzania Bara", "2023–24", [
        ["Azam", "Dar es Salaam"], ["Coastal Union", "Tanga"], ["Dodoma Jiji", "Dodoma"], ["JKT Tanzania", "Dar es Salaam"],
        ["Kagera Sugar", "Bukoba"], ["KMC", "Dar es Salaam"], ["Mashujaa", "Dar es Salaam"], ["Mtibwa Sugar", "Morogoro"],
        ["Namungo", "Dar es Salaam"], ["Tanzania Prisons", "Dar es Salaam"], ["Simba", "Dar es Salaam"], ["Singida Fountain Gate", "Singida"],
        ["Young Africans", "Dar es Salaam"], ["Ihefu", "Iringa"], ["Geita Gold", "Geita"],
      ]),
      d2("TZ", "Championship League"),
    ],
  },
  TG: {
    source: wiki("Togolese_Championnat_National"),
    leagues: [
      d1("TG", "Championnat National de Première Division", "2021–22", [
        ["Anges FC", "Notsé", "A"], ["AS Gbohloé-Su des Lacs", "Aného", "A"], ["AS OTR", "Lomé", "A"], ["AS Togo-Port", "Lomé", "A"],
        ["Dynamic Togolais", "Lomé", "A"], ["Entente II", "Lomé", "A"], ["Gomido FC", "Kpalimé", "A"], ["Kotoko FC", "Lavié", "A"],
        ["AC Semassi", "Sokodé", "B"], ["ASC Kara", "Kara", "B"], ["ASKO Kara", "Kara", "B"], ["Binah FC", "Pagouda", "B"],
        ["Ifodje Atakpamé", "Atakpamé", "B"], ["Kakadlé FC", "Niamtougou", "B"], ["Sara Sport FC", "Bafilo", "B"], ["Unisport FC", "Sokodé", "B"],
      ]),
      d2("TG", "Championnat National de 2ème Division"),
    ],
  },
  TN: {
    source: wiki("Tunisian_Ligue_Professionnelle_1"),
    leagues: [
      d1("TN", "Ligue Professionnelle 1", "2026–27", [
        ["AS Marsa", "La Marsa"], ["Club Africain", "Tunis"], ["CA Bizertin", "Bizerte"], ["CS Hammam-Lif", "Hammam-Lif"],
        ["CS Sfaxien", "Sfax"], ["ES Hammam Sousse", "Hammam Sousse"], ["ES Métlaoui", "Métlaoui"], ["Étoile du Sahel", "Sousse"],
        ["Espérance de Tunis", "Tunis"], ["ES Zarzis", "Zarzis"], ["JS El Omrane", "Tunis"], ["Olympique Béja", "Béja"],
        ["PS Sakiet Eddaïer", "Sakiet Eddaïer"], ["Stade Tunisien", "Le Bardo"], ["US Ben Guerdane", "Ben Guerdane"], ["US Monastir", "Monastir"],
      ]),
      d2("TN", "Ligue Professionnelle 2"),
    ],
  },
  UG: {
    source: wiki("2025%E2%80%9326_Uganda_Premier_League"),
    leagues: [
      d1("UG", "Uganda Premier League", "2025–26", [
        ["Calvary", "Yumbe"], ["Bul FC", "Jinja"], ["Express", "Kampala"], ["KCCA FC", "Kampala"],
        ["Kitara", "Hoima"], ["Lugazi", "Lugazi"], ["Maroons FC", "Kampala"], ["Mbarara City FC", "Mbarara"],
        ["Buhimba Saints", "Kagadi"], ["National Enterprises Corporation", "Bugolobi"], ["Police FC", "Jinja"], ["Uganda People's Defence Force", "Bombo"],
        ["Uganda Revenue Authority SC", "Kampala"], ["SC Villa", "Kampala"], ["Vipers SC", "Wakiso"], ["Entebbe UPPC", "Entebbe"],
      ], { sponsorName: "StarTimes Uganda Premier League" }),
      d2("UG", "FUFA Big League"),
    ],
  },
  ZM: {
    source: wiki("Zambia_Super_League"),
    leagues: [
      d1("ZM", "Zambia Super League", "2025–26", [
        ["Atletico Lusaka", "Lusaka"], ["Forest Rangers", null], ["Green Buffaloes", null], ["Green Eagles", null],
        ["Kabwe Warriors", "Kabwe"], ["MUZA", null], ["Mufulira Wanderers", "Mufulira"], ["Nchanga Rangers", null],
        ["Nkana", null], ["Nkwazi", null], ["Power Dynamos", null], ["Red Arrows", null],
        ["Trident", null], ["Mines United", null], ["Prison Leopards", null], ["Young Buffaloes", null],
        ["Zanaco", null], ["ZESCO United", null],
      ], { sponsorName: "MTN Super League" }),
      d2("ZM", "National League"),
    ],
  },
  ZW: {
    source: wiki("Zimbabwe_Premier_Soccer_League"),
    leagues: [
      d1("ZW", "Premier Soccer League", "2025", [
        ["Bikita Minerals", "Bikita"], ["CAPS United", "Harare"], ["Chicken Inn", "Bulawayo"], ["Dynamos", "Harare"],
        ["Green Fuel", "Chegutu"], ["Herentals", "Harare"], ["Highlanders", "Bulawayo"], ["ZPC Kariba", "Kariba"],
        ["Kwekwe United", "Kwekwe"], ["Manica Diamonds", "Manica"], ["Ngezi Platinum Stars", "Ngezi"], ["MWOS", "Harare"],
        ["FC Platinum", "Zvishavane"], ["Scottland", "Harare"], ["Simba Bhora", "Mashonaland East"], ["TelOne", "Harare"],
        ["Triangle United", "Triangle"], ["Yadah", "Harare"],
      ], { sponsorName: "Castle Lager Premier Soccer League" }),
      d2("ZW", "Division One"),
    ],
  },
};

const hashOf = (s) => {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
};

/**
 * Liga femenina de un país en la misma forma que las masculinas (id
 * "<iso>-w1", `gender: "women"`), para que liga, club y jugadora usen las
 * mismas vistas. Datos de women/data/womenLeagues.json (Wikipedia): nombre,
 * campeona y clubes. Sin lista de clubes en la fuente (o con menos de 8), la
 * lista se genera: la campeona real y la sección femenina de los clubes de la
 * 1.ª división masculina del país (`mock: ["teams"]`). Un club con el mismo
 * nombre que uno masculino lleva " Women" para tener su propia ficha.
 */
const buildWomenLeague = (iso) => {
  const w = WOMEN_RAW[iso];
  if (!w) return null;
  const men = COUNTRY_LEAGUES[iso]?.leagues ?? [];
  const menSlugs = new Set(men.flatMap((l) => l.teams.map(([n]) => clubSlug(n))));
  const own = (n) => (menSlugs.has(clubSlug(n)) ? `${n} Women` : n);
  const real = w.teams.length >= 8;
  let teams;
  if (real) teams = w.teams.map(([n]) => [own(n), null]);
  else {
    const size = Math.max(8, Math.min(14, w.teamsCount ?? 10));
    const pool = (men.find((l) => l.tier === 1)?.teams ?? [])
      .map(([n, city]) => [`${n} Women`, city ?? null])
      .sort((a, b) => hashOf(`${iso}:${a[0]}`) - hashOf(`${iso}:${b[0]}`));
    const champ = w.champion ? [[own(w.champion), null]] : [];
    teams = [...champ, ...pool.filter(([n]) => !champ.some(([c]) => clubSlug(c) === clubSlug(n)))].slice(0, size);
  }
  return {
    id: `${iso.toLowerCase()}-w1`,
    tier: 1,
    gender: "women",
    name: w.name,
    ...(w.sponsorName ? { sponsorName: w.sponsorName } : {}),
    season: null,
    champion: w.champion ?? null,
    teams,
    ...(real ? {} : { mock: ["teams"] }),
  };
};

const leaguesCache = new Map();
/**
 * Ligas de un país (por ISO alpha-2): las masculinas reales y, al final, la
 * femenina si la hay; null si no hay datos. Las masculinas son las de
 * COUNTRY_LEAGUES (los directorios de clubes, entrenadores… solo usan esas).
 */
export const leaguesFor = (iso) => {
  if (!iso) return null;
  const up = String(iso).toUpperCase();
  if (!leaguesCache.has(up)) {
    const men = COUNTRY_LEAGUES[up] ?? null;
    const women = buildWomenLeague(up);
    leaguesCache.set(up, !men && !women ? null : { source: men?.source ?? null, leagues: [...(men?.leagues ?? []), ...(women ? [women] : [])] });
  }
  const base = leaguesCache.get(up);
  // Ligas de la API del país (ya cargadas con useApiCountry), detrás de las estáticas.
  const api = apiLeaguesOf(up);
  if (!api.length) return base;
  const key = `${up}:${apiStoreVersion()}`;
  if (!mergedCache.has(key)) mergedCache.set(key, { source: base?.source ?? null, leagues: [...(base?.leagues ?? []), ...api] });
  return mergedCache.get(key);
};
const mergedCache = new Map();

/** Nombre de una liga para mostrar: el real o, si no se conoce, el genérico traducido. */
export const leagueLabel = (league, t) => (league?.nameKey ? t(league.nameKey, league.name) : league?.name);

/** ¿Es una liga femenina? */
export const isWomenLeague = (league) => league?.gender === "women";

/** Identificador de URL de un club dentro de su país ("Al Ahly" → "al-ahly"). */
export const clubSlug = (name) => String(name)
  .normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Busca un club de un país por su slug: { league, name, city, group } o null. */
export const findClub = (iso, slug) => {
  const data = leaguesFor(iso);
  for (const league of data?.leagues ?? []) {
    for (const [name, city, group] of league.teams) {
      if (clubSlug(name) === slug) return { league, name, city, group: group ?? null };
    }
  }
  return null;
};

/** Slug sin el sufijo de club ("enyimba-f-c" → "enyimba", "rangers-international-football-club" → "rangers-international"). */
const baseSlug = (slug) => slug.replace(/-(f-c|fc|s-c|sc|football-club|sporting-club|club)$/, "");

/** Clubes de un país que corresponden a un slug: exacto, por nombre oficial (clubIdentity) o sin sufijo. */
const exactIn = (iso, s) => {
  const hits = [];
  const ident = IDENTITY[iso] ?? {};
  for (const league of leaguesFor(iso)?.leagues ?? []) {
    for (const [n] of league.teams) {
      const t = clubSlug(n);
      const official = ident[t]?.fullName ? baseSlug(clubSlug(ident[t].fullName)) : null;
      if (t === s || baseSlug(t) === baseSlug(s) || (official && official === baseSlug(s))) hits.push(n);
    }
  }
  return [...new Set(hits)];
};

/** Clubes de un país cuyo nombre empieza por el otro ("Remo" ↔ "Remo Stars"). */
const prefixIn = (iso, s) => [...new Set((leaguesFor(iso)?.leagues ?? []).flatMap((l) => l.teams.map(([n]) => n))
  .filter((n) => { const t = clubSlug(n); return s.startsWith(`${t}-`) || t.startsWith(`${s}-`); }))];

/** El único candidato de una lista [{ iso, name }] (si hay varios, el nombre es ambiguo: null). */
const only = (list) => (list.length === 1 ? { iso: list[0].iso, club: findClub(list[0].iso, clubSlug(list[0].name)) } : null);
const across = (isos, fn) => isos.flatMap((iso) => fn(iso).map((name) => ({ iso, name })));

/**
 * Club de liga africana por nombre: { iso, club } o null. Se usa para enlazar el
 * club de un convocado o de la trayectoria de un jugador con su ficha.
 * - `iso`: país del club, si se conoce: solo se busca ahí (antes, "Al-Hilal" de
 *   Sudán acababa en el Al-Hilal de Libia y "Young Africans" de Tanzania en Namibia).
 * - `prefer`: país más probable (el de la liga del jugador): se mira primero.
 * Acepta el nombre oficial ("Rangers International" = Enugu Rangers) y sufijos
 * ("Al Ahly SC" = "Al Ahly"). Si el nombre es ambiguo entre países, devuelve null:
 * mejor sin enlace que un enlace al club equivocado.
 */
export const findClubAnywhere = (name, { iso = null, prefer = null } = {}) => {
  if (!name) return null;
  const s = clubSlug(String(name).trim());
  if (!s) return null;
  if (iso) return only(across([iso], (x) => exactIn(x, s))) ?? only(across([iso], (x) => prefixIn(x, s)));
  if (prefer) {
    const hit = only(across([prefer], (x) => exactIn(x, s))) ?? only(across([prefer], (x) => prefixIn(x, s)));
    if (hit) return hit;
  }
  const all = Object.keys(COUNTRY_LEAGUES);
  const exact = across(all, (x) => exactIn(x, s));
  if (exact.length) return only(exact);
  return only(across(all, (x) => prefixIn(x, s)));
};

let africanSlugs = null;
/** ¿Es un club de alguna liga africana de los datos? (rápido: conjunto en caché; acepta sufijos). */
export const isAfricanLeagueClub = (name) => {
  if (!name) return false;
  if (!africanSlugs) africanSlugs = new Set(Object.values(COUNTRY_LEAGUES).flatMap((c) => c.leagues.flatMap((l) => l.teams.map(([n]) => clubSlug(n)))));
  const s = clubSlug(String(name).trim());
  if (africanSlugs.has(s)) return true;
  for (const t of africanSlugs) if (s.startsWith(`${t}-`) || t.startsWith(`${s}-`)) return true;
  return false;
};

/** ¿Juega este club (por nombre) en la liga femenina de su país? */
export const isWomenClub = (iso, club) => Boolean(iso && club && findClub(iso, clubSlug(club))?.league.gender === "women");
