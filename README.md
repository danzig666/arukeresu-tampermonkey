# Árukereső - Egyetlen ajánlatlista

**Melyik bolt a legolcsóbb, ha a szállítást is beleszámolod?** A Tampermonkey-script az Árukereső termékoldalain egyetlen listába rendezi a raktáron lévő ajánlatokat. Minden ajánlat fölött jobbra, nagy számokkal mutatja a végösszeget. A kiemelések nem befolyásolják a sorrendet.

[![Telepítés vagy frissítés Tampermonkey-val](https://img.shields.io/badge/Tampermonkey-Telep%C3%ADt%C3%A9s_vagy_friss%C3%ADt%C3%A9s-146c43?style=for-the-badge)](https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/refs/heads/main/Arukereso-EgyLista.user.js)

**1.6.1** · [Közvetlen telepítés](https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/refs/heads/main/Arukereso-EgyLista.user.js) · [Forráskód](./Arukereso-EgyLista.user.js) · [Kipróbálás a TP-Link UB500 PLUS oldalán](https://bluetooth-adapter.arukereso.hu/tp-link/ub500-plus-p1126653598/)

## Előtte és utána

A két kép ugyanannak a Bluetooth-adapternek az ajánlatait mutatja. Az árak a képernyőképek készítésekor érvényesek.

### Előtte - az eredeti mobilnézet

A Tutitinta **5 260 Ft-os** ajánlata kétszer szerepel. Először a kiemelt boltok között, majd az Árukeresőn megvásárolható ajánlatoknál. A kártyákon a szállítási díj nem látszik.

<a href="docs/elotte.webp"><img src="docs/elotte.webp" width="360" alt="A TP-Link UB500 PLUS eredeti mobilos listája a kétszer megjelenő Tutitinta-ajánlattal"></a>

### Utána - rendezés szállítással, asztali nézetben

A 14 sorból 13 egyedi ajánlat maradt, közülük 6 volt raktáron. A kép az első hármat mutatja. A Tutitinta egyszer szerepel, **6 360 Ft** végösszeggel.

[![A szállítással rendezett lista első három ajánlata 6 280, 6 360 és 6 420 forintos végösszeggel](docs/utana.jpg)](docs/utana.jpg)

| Bolt | Termékár | Szállítás | Végösszeg |
| --- | ---: | ---: | ---: |
| Allegro | 4 790 Ft | 1 490 Ft | **6 280 Ft** |
| Tutitinta | 5 260 Ft | 1 100 Ft | **6 360 Ft** |
| iWay | 4 430 Ft | 1 990 Ft | **6 420 Ft** |

A termék az iWaynél volt a legolcsóbb. Szállítással együtt az Allegro ajánlata **140 Ft-tal kevesebbe** került.

## Telepítés

1. Telepítsd és engedélyezd a [Tampermonkey](https://www.tampermonkey.net/) bővítményt.
2. Kattints a **[Telepítés vagy frissítés](https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/refs/heads/main/Arukereso-EgyLista.user.js)** gombra. A Tampermonkey ablakában hagyd jóvá a műveletet.
3. Töltsd újra a termékoldalt. A **Boltok és árak** résznél keresd az **Egy lista** gombot.

Ha korábban kézzel másoltad be a scriptet, ellenőrizd, hogy csak egy példány legyen aktív. A Tampermonkey a saját beállításai szerint a GitHub `main` ágáról ellenőrzi a frissítéseket.

## Használat

| Vezérlő | Mit csinál? |
| --- | --- |
| **Ár + szállítás** | A termékár és a szállítási díj összege szerint rendez, a legolcsóbbal kezdve. |
| **Csak ár** | Visszavált a termékár szerinti rendezésre. A végösszeg továbbra is látható. |
| **Egy lista** | Megnyitja a részleteket. Itt látod, hány sorból hány egyedi, raktáron lévő ajánlat maradt, és hány díjat kellett becsülni. |
| **Újrakeresés** | Újra feldolgozza az ajánlatokat, és szükség esetén megismétli a díjak lekérését. |
| **×** | Az oldal újratöltéséig elrejti a vezérlősávot. |

A script megjegyzi az utolsó rendezést az Árukereső különböző termékoldalain és aldomainjein. Az oldal saját **Rendezés** menüjében a bolt értékelése, a készlet és a távolság is választható. A távolsághoz az oldal kiindulási helyet kérhet. A külön blokkok egyesítésekor a sorrend a kártyákon elérhető adatok pontosságától függ.

### Mely ajánlatok maradnak a listában?

- A script csak az egyértelműen raktáron lévő ajánlatokat mutatja. A várható szállítási idő önmagában nem igazolja a készletet.
- Az ajánlat azonosítója, illetve a bolt és az ár egyezése alapján kiszűri az ismétlődéseket. Két különböző bolt azonos árú ajánlata megmarad.
- A már betöltött ajánlatokat dolgozza fel, és változáskor újraszámolja a sorrendet. A kategóriaoldalakat nem módosítja.

## Szállítási díjak és becslések

**Szállítással** - a zöld összeg a termékár és az ismert díj összege. Az egyértelműen ingyenes kiszállítás 0 Ft-tal számít. Az ingyenes személyes átvétel önmagában nem jelent ingyenes házhozszállítást.

**Becsült végösszeg** - ha hiányzik a díj, a script a többi egyedi, raktáron lévő ajánlat ismert díjainak egész forintra kerekített átlagát adja a termékárhoz. A becslés alatt látható a felhasznált díjak száma. Azonos végösszegnél az ismert díjú ajánlat kerül előre.

**Termékár** - ha egyetlen díjat sem sikerül kiolvasni, a script jelzi, hogy nincs miből becsülni. Ilyenkor a termékár alapján rendez. Ha csak egy ajánlat van raktáron, azt külön jelzi.

A tényleges díj függhet a címtől, a szállítási módtól és a kosár tartalmától. Rendelés előtt ellenőrizd a bolt végösszegét.

## Mobilos példa és engedélyek

Az alábbi képen egy [Gigabyte RTX 5060 Ti](https://www.arukereso.hu/videokartya-c3142/gigabyte/geforce-rtx-5060-ti-windforce-max-oc-16gb-gddr7-128bit-gv-n506twf2max-oc-16gd-p1233213814/) ajánlatai látszanak androidos Vivaldiban. A 11 raktáron lévő ajánlatból 9-hez sikerült díjat párosítani. A másik kettőnél a script **809 Ft** átlagos szállítással számolt.

<a href="docs/mobil.webp"><img src="docs/mobil.webp" width="360" alt="Az Egy lista részletei Vivaldiban, 9 párosított díj és 2 becsült ajánlat"></a>

- A `GM_getValue` és a `GM_setValue` a rendezési módot olvassa és menti a Tampermonkey tárhelyén.
- Ha mobilon legalább egy díj hiányzik, a script a `GM_xmlhttpRequest` segítségével egyszer megpróbálja lekérni ugyanannak a terméknek az asztali nézetét. A kérés az aktuális Árukereső-domainre megy (`@connect self`), sütik és URL-paraméterek nélkül.
- A díjat egyező termékár és azonosítható ajánlat vagy bolt esetén veszi át. Ha több eltérő díjat talál ugyanahhoz az ajánlathoz, becslést használ, amennyiben van hozzá adat.

## Hibaelhárítás

**A telepítés megáll a „Script Installation” oldalon.** Frissítsd a Tampermonkey-t. Ha elérhető, válaszd az **Inline** vagy az **Auto** telepítési módot, majd [indítsd újra a telepítést](https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/refs/heads/main/Arukereso-EgyLista.user.js). [Kapcsolódó hibajegy](https://github.com/Tampermonkey/tampermonkey/issues/2863)

**Nem jelenik meg az Egy lista gomb.** Ellenőrizd, hogy termékoldalon vagy-e, a script aktív-e, és a Tampermonkey hozzáfér-e az oldalhoz. Chromium-alapú böngészőben ellenőrizd a [felhasználói scriptek futtatási engedélyét](https://www.tampermonkey.net/faq.php?ext=dhdg&q=Q209).

**Hiányzik a szállítási díj.** Nyisd meg az **Egy lista** panelt, és nyomd meg az **Újrakeresés** gombot. A HTTP 200 sikeres választ jelez. A **Párosított díjak** száma mutatja, hány ajánlatot sikerült kiegészíteni.

Ha a hiba megmarad, [nyiss hibajegyet](https://github.com/danzig666/arukeresu-tampermonkey/issues/new) a termék linkjével, a böngésző és a script verziójával, valamint a megnyitott panel képernyőképével. A személyes adatokat takard ki.
