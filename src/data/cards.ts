import { slugify } from '../game/deck'
import type { Card, CategoryId, Difficulty } from '../game/types'

/*
 * The built-in deck. One card per line: difficulty (1 lahka, 2 srednja, 3 težka),
 * a space, then the text on the card. Edit freely; duplicates are caught by the tests.
 */
/** The built-in deck has no cards for `nasa`: that category is for the players' own cards. */
type DeckCategory = Exclude<CategoryId, 'nasa'>

const DECK: Record<DeckCategory, string> = {
  osebnosti: `
1 France Prešeren
1 Ivan Cankar
1 Primož Trubar
1 Josip Broz Tito
1 Melania Trump
1 Borut Pahor
1 Janez Janša
2 Robert Golob
2 Nataša Pirc Musar
2 Marjan Šarec
2 Milan Kučan
2 Janez Drnovšek
2 Slavoj Žižek
2 Jože Plečnik
2 Josip Jurčič
2 Fran Levstik
2 Simon Gregorčič
2 Oton Župančič
2 Srečko Kosovel
2 Ivan Tavčar
2 Fran Saleški Finžgar
2 Prežihov Voranc
2 Janez Vajkard Valvasor
2 Rudolf Maister
2 Jakob Aljaž
2 Svetlana Makarovič
2 Tone Pavček
2 Boris Pahor
2 Ivana Kobilca
2 Desa Muck
3 Herman Potočnik Noordung
3 Jurij Vega
3 Jožef Stefan
3 Friderik Pregl
3 Ivan Grohar
3 Rihard Jakopič
3 Alma Karlin
3 Valentin Vodnik
3 Anton Aškerc
3 Anton Martin Slomšek
3 Edvard Kardelj
3 Dragotin Kette
3 Josip Murn
3 Ciril Kosmač
3 Zoran Mušič
3 Edvard Rusjan
3 Jurij Dalmatin
3 Ivan Hribar
3 Lojze Peterle
3 Vladimir Bartol
3 Drago Jančar
3 Tomaž Šalamun
3 Kajetan Kovič
3 Ela Peroci
3 Fran Milčinski
3 Peter Florjančič
`,
  sport: `
1 Luka Dončić
1 Tadej Pogačar
1 Primož Roglič
1 Jan Oblak
1 Janja Garnbret
1 Tina Maze
1 Peter Prevc
1 Anže Kopitar
1 Goran Dragić
2 Nika Prevc
2 Domen Prevc
2 Benjamin Šeško
2 Josip Iličić
2 Samir Handanović
2 Zlatko Zahović
2 Srečko Katanec
2 Primož Kozmus
2 Bojan Križaj
2 Jure Franko
2 Leon Štukelj
2 Petra Majdič
2 Urška Žolnir
2 Tina Trstenjak
2 Davo Karničar
2 Martin Strel
2 Ilka Štuhec
2 Primož Peterka
2 Tim Gajser
2 Eurobasket 2017
2 Zlata lisica
2 Ljubljanski maraton
3 Rok Petrovič
3 Mateja Svet
3 Miroslav Cerar
3 Jure Robič
3 Robert Kranjec
3 Anže Lanišek
3 Jakov Fak
3 Matej Mohorič
3 Žan Kranjec
3 Benjamin Savšek
3 Polona Hercog
3 Tamara Zidanšek
3 Jure Košir
3 Pokal Vitranc
3 Dirka po Sloveniji
`,
  glasba: `
1 Ansambel bratov Avsenik
1 Joker Out
2 Laibach
2 Slavko Avsenik
2 Lojze Slak
2 Siddharta
2 Magnifico
2 Vlado Kreslin
2 Zoran Predin
2 Helena Blagne
2 Jan Plestenjak
2 Nina Pušlar
2 Modrijani
2 Atomik Harmonik
2 Čuki
2 Adi Smolar
2 Perpetuum Jazzile
2 Na Golici
2 Kekčeva pesem
2 EMA
3 Raiven
3 Lea Sirk
3 Maraaya
3 Zalagasper
3 Omar Naber
3 Darja Švajger
3 Dan D
3 Pankrti
3 Buldožer
3 Lačni Franz
3 Big Foot Mama
3 Tabu
3 Elvis Jackson
3 Pop Design
3 Oto Pestner
3 Neisha
3 Tinkara Kovač
3 Alenka Gotar
3 Mi2
3 Šank Rock
3 Iztok Mlakar
3 Hamo & Tribute 2 Love
3 Kingston
3 Slovenska filharmonija
`,
  zabava: `
1 Naša mala klinika
1 Kmetija
1 Slovenija ima talent
1 24ur
1 POP TV
1 RTV Slovenija
2 Kanal A
2 Odmevi
2 Ena žlahtna štorija
2 TV Dober dan
2 Ljubezen po domače
2 Zvezde plešejo
2 Lahko noč, otroci
2 Živ žav
2 Male sive celice
2 Teletekst
2 Petelinji zajtrk
2 Kajmak in marmelada
2 Gremo mi po svoje
2 Moj ata, socialistični kulak
2 Sreča na vrvici
2 Poletje v školjki
2 Jonas Žnidaršič
2 Lado Bizovičar
2 Branko Đurić - Đuro
2 Klemen Slakonja
2 Sašo Hribar
2 Radio Ga-Ga
2 Mario Galunič
2 Festival Lent
3 Vesna
3 Ne joči, Peter
3 Ekspres, ekspres
3 Na svoji zemlji
3 Rdeči boogie
3 Boris Kobal
3 Vid Valič
3 Jure Godler
3 Tadej Toš
3 Polde Bibič
3 Jurij Zrnec
3 Festival slovenskega filma
`,
  kraji: `
1 Triglav
1 Blejski otok
1 Bohinjsko jezero
1 Postojnska jama
1 Piran
1 Portorož
1 Koper
1 Ljubljanski grad
1 Tromostovje
1 Zmajski most
1 Prešernov trg
1 Predjamski grad
1 Planica
1 Kranjska Gora
1 Soča
1 Maribor
1 Pohorje
1 Ptuj
1 Celje
1 Šmarna gora
1 Park Tivoli
1 Prekmurje
1 Kras
1 Gorenjska
1 Štajerska
1 Primorska
1 Dolenjska
2 Blejski grad
2 Škocjanske jame
2 Vršič
2 Logarska dolina
2 Velika planina
2 Lipica
2 Stara trta
2 Celjski grad
2 Cerkniško jezero
2 Slap Savica
2 Vintgar
2 Krvavec
2 Rogla
2 Kranj
2 Nova Gorica
2 Murska Sobota
2 Goriška brda
2 Nebotičnik
2 Metelkova
2 Mangart
2 Kolpa
2 Sečoveljske soline
2 Bela krajina
2 Koroška
2 Notranjska
2 Idrija
2 Velenje
2 Trbovlje
2 Ljubljanica
2 Kobarid
2 Bovec
2 Letalnica bratov Gorišek
2 Pot ob žici
2 Triglavski narodni park
3 Ljubljansko barje
3 Rakov Škocjan
3 Slap Kozjak
3 Krn
3 Snežnik
3 Stična
3 Hrastovlje
3 Mozirski gaj
3 Arboretum Volčji Potok
3 Otočec
3 Žička kartuzija
3 Strunjan
`,
  hrana: `
1 Kranjska klobasa
1 Potica
1 Prekmurska gibanica
1 Štruklji
1 Ajdovi žganci
1 Jota
1 Kremšnita
1 Kraški pršut
1 Kislo zelje
1 Bučno olje
1 Burek
1 Čevapčiči
1 Krof
1 Goveja juha
1 Palačinke
1 Dunajski zrezek
1 Pomfri
1 Pivo Laško
1 Pivo Union
1 Cockta
1 Radenska
1 Argeta
1 Smoki
1 Gorenjka
1 Šnops
2 Idrijski žlikrofi
2 Ričet
2 Bograč
2 Belokranjska pogača
2 Pohorska omleta
2 Ocvirki
2 Zaseka
2 Ješprenj
2 Kisla repa
2 Pleskavica
2 Krvavica
2 Šmorn
2 Obara
2 Medenjaki
2 Teran
2 Cviček
2 Viljamovka
2 Brinjevec
2 Slivovka
2 Šumi bonboni
3 Prleška tünka
3 Matevž
3 Kotlovina
3 Refošk
3 Rebula
3 Šmarnica
3 Frutabela
`,
  liki: `
1 Kekec
1 Martin Krpan
1 Peter Klepec
1 Kralj Matjaž
1 Zlatorog
1 Muca Copatarica
1 Maček Muri
1 Zdravljica
2 Bedanec
2 Pehta
2 Lepa Vida
2 Povodni mož
2 Butalci
2 Mojca Pokrajculja
2 Pedenjped
2 Piki Jakob
2 Pekarna Mišmaš
2 Sapramiška
2 Kuža Luža
2 Zvezdica Zaspanka
2 Bratovščina Sinjega galeba
2 Krst pri Savici
2 Deseti brat
2 Na klancu
2 Cvetje v jeseni
2 Pod svobodnim soncem
2 Skodelica kave
2 Solzice
3 Kosobrin
3 Desetnica
3 Moj dežnik je lahko balon
3 Veveriček posebne sorte
3 Zverinice iz Rezije
3 Naočnik in Očalnik
3 Hlapec Jernej in njegova pravica
3 Visoška kronika
3 Alamut
3 Sonetni venec
3 Abecednik
3 Samorastniki
`,
  poslovensko: `
1 Kozolec
1 Lipicanec
1 Kurent
1 Martinovanje
1 Pustovanje
1 Miklavž
1 Dedek Mraz
1 Vinjeta
1 Fičo
1 Gorenje
1 Mercator
1 Planinska koča
1 Prešernov dan
1 Tolar
1 Slovenska zastava
1 Nedeljsko kosilo
1 Gasilska veselica
1 Šolska malica
1 Pirhi
2 Panjska končnica
2 Kranjska čebela
2 Čebelnjak
2 Koline
2 Maturantska četvorka
2 Štafeta mladosti
2 Študentski bon
2 Rog Pony
2 Elan
2 Krka
2 Petrol
2 Slovenske železnice
2 Bicikelj
2 Dan državnosti
2 Plebiscit
2 Desetdnevna vojna
2 Narodna noša
2 Klopotec
2 Frajtonarica
2 Ohcet
2 Butara
2 Velikonočni žegen
2 Prvomajski kres
2 Vikendica
2 Idrijska čipka
2 Lectovo srce
2 Dvojina
2 Strešica
3 Pipistrel
3 Urbana
3 Slovenska planinska pot
3 Avba
3 Šranga
3 Žegnanje
3 Mlaj
3 Peko
3 Alpina
3 Iskra
`,
  svet: `
1 Albert Einstein
1 Leonardo da Vinci
1 Napoleon
1 Kleopatra
1 Elvis Presley
1 Michael Jackson
1 Freddie Mercury
1 The Beatles
1 Mozart
1 Shakespeare
1 Charlie Chaplin
1 Marilyn Monroe
1 Harry Potter
1 James Bond
1 Batman
1 Spider-Man
1 Superman
1 Miki Miška
1 Tom in Jerry
1 Smrkci
1 Shrek
1 Pika Nogavička
1 Ostržek
1 Rdeča kapica
1 Sneguljčica
1 Pepelka
1 Darth Vader
1 Sherlock Holmes
1 Lionel Messi
1 Cristiano Ronaldo
1 Michael Jordan
1 Usain Bolt
1 Roger Federer
1 Novak Đoković
1 Muhammad Ali
1 Elon Musk
1 Barack Obama
1 Donald Trump
1 Kraljica Elizabeta II.
1 Taylor Swift
1 Lady Gaga
1 Leonardo DiCaprio
1 Brad Pitt
1 Tom Cruise
1 Arnold Schwarzenegger
1 Mr. Bean
1 Homer Simpson
1 Spužva Bob
1 Super Mario
1 Peter Pan
1 Mali princ
1 Robin Hood
1 Tarzan
1 Drakula
1 Mona Lisa
1 Eifflov stolp
1 Kip svobode
1 Kitajski zid
1 Piramide
1 Kolosej
1 Titanik
1 Nikola Tesla
1 Pablo Picasso
1 Vincent van Gogh
1 Isaac Newton
1 Krištof Kolumb
1 Neil Armstrong
1 Steve Jobs
1 Bill Gates
1 Mati Terezija
1 Mahatma Gandhi
1 Nelson Mandela
1 Medved Pu
1 Pujsa Pepa
1 Čebelica Maja
1 Kralj levov
1 Bambi
1 Gospodar prstanov
1 Božiček
2 Madonna
2 Trnuljčica
2 Asterix
2 Garfield
2 Gandalf
2 Indiana Jones
2 Beyoncé
2 Adele
2 Eminem
2 Rihanna
2 Angelina Jolie
2 Pikaču
2 Kapitan Kljuka
2 Don Kihot
2 Frankenstein
2 Big Ben
2 Frida Kahlo
2 Charles Darwin
2 Marie Curie
2 Jurij Gagarin
2 Mark Zuckerberg
2 Greta Thunberg
2 Dalajlama
2 Martin Luther King
2 Gargamel
2 Rožnati panter
2 Zorro
2 Popaj
2 Heidi
2 Grinch
2 Hobit
2 Pesem Evrovizije
3 Tintin
3 Mumini
`,
}

function parseDeck(deck: Record<DeckCategory, string>): Card[] {
  const cards: Card[] = []
  for (const [category, block] of Object.entries(deck) as [DeckCategory, string][]) {
    for (const line of block.split('\n')) {
      const match = /^([123]) (.+)$/.exec(line.trim())
      if (!match) continue
      const text = (match[2] as string).trim()
      cards.push({ id: `${category}-${slugify(text)}`, text, category, difficulty: Number(match[1]) as Difficulty })
    }
  }
  return cards
}

export const BUILT_IN_CARDS: Card[] = parseDeck(DECK)
