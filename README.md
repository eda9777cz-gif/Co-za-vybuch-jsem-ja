# Kdo bouchne? 💣

Párty hra do prohlížeče pro 2–8 lidí. Každý má na čele slovo, které vidí všichni kromě něj. Ptáš se ano/ne, stůl hlasuje a za každé NE stříháš drát na bombě.

## Jak hrát

1. Jeden hráč založí místnost a pošle ostatním odkaz.
2. Zavolejte si (třeba přes Discord). Hra hlasový chat nemá, otázky jdou i psát.
3. Hostitel musí nechat kartu otevřenou, hra běží u něj.

## Pravidla

- **ANO**: ptáš se dál, nejvýš třikrát za hru.
- **MOŽNÁ** (i remíza v hlasování): hraje další.
- **NE**: během rozcvičky hraje další, potom stříháš drát. Jeden z nich bombu odpálí.
- **Špatný tip**: stříháš vždycky.
- Kdo uhodne, je v bezpečí a dostane chaos karty. Kdo bouchne, dál hlasuje.
- Poslední hráč má jednu otázku. Při NE stříhá jeden ze dvou drátů a pak vybírá své slovo ze seznamu.

## Vývoj

Bez sestavení, stačí jakýkoli statický server. `engine.js` jsou pravidla, `words.js` balíčky slov, `art.js` grafika, `game.js` síť a obrazovka. Hráči se propojují přímo přes WebRTC ([PeerJS](https://peerjs.com)).

Hra je inspirovaná žánrem „hádej, kdo jsem“ a hrou *WHAT THE BOOM AM I?* od Good Mood Games. Není s ní nijak spojená a nepoužívá její grafiku ani texty.
