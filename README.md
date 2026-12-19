# Árukereső - Egyetlen ajánlatlista

Az Árukereső termékoldalain egyetlen listában láthatod a raktáron lévő ajánlatokat. Minden kártya első sorában a szállítással számolt végösszeg jelenik meg, bármelyik rendezést választod. A kiemelés nem ad előnyt a rendezésben. Az ismétlődő ajánlat csak egyszer jelenik meg.

[![Telepítés vagy frissítés Tampermonkey-val](https://img.shields.io/badge/Tampermonkey-Telep%C3%ADt%C3%A9s_vagy_friss%C3%ADt%C3%A9s-146c43?style=for-the-badge)](https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/refs/heads/main/Arukereso-EgyLista.user.js)

[Telepítés vagy frissítés](https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/refs/heads/main/Arukereso-EgyLista.user.js) · [Forráskód](./Arukereso-EgyLista.user.js) · [Kipróbálás az Árukeresőn](https://bluetooth-adapter.arukereso.hu/tp-link/ub500-plus-p1126653598/)

## Telepítés

Ha a [Tampermonkey](https://www.tampermonkey.net/) már fut a böngésződben, kattints a fenti zöld gombra. A megnyíló Tampermonkey-ablakban erősítsd meg a telepítést vagy a frissítést, majd töltsd újra a megnyitott termékoldalakat.

> **Ha a „Script Installation” oldalon ragadsz**, frissítsd a Tampermonkey bővítményt. Az 5.6.6242-es verzióban jelent meg a köztes oldalt kihagyó telepítés. A bővítmény beállításaiban válaszd az **Inline** vagy az **Auto** telepítési módot, ha elérhető, majd [kattints újra a telepítéshez](https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/refs/heads/main/Arukereso-EgyLista.user.js). [Hibajegy](https://github.com/Tampermonkey/tampermonkey/issues/2863) · [Verziótörténet](https://www.tampermonkey.net/changelog.php?locale=en&more=true&show=firb)

## Mobilos ellenőrzés az 1.3.0 verziótól

Az 1.3.1 verziótól a lista felett az **Egy lista** gomb mutatja az egyedi, raktáron lévő ajánlatok számát és a rendezési módot. Az **Ár + szállítás** gombbal válthatsz a végösszeg szerinti rendezésre. Mobilon a kártyák az eredeti helyükön maradnak az oldal HTML-jében, a képernyőn a kiválasztott sorrendben jelennek meg. Az × a következő újratöltésig elrejti a jelzést.

- **0 ajánlat** esetén nyisd meg a Boltok és árak részt, majd a gombon belül az Újrakeresést. Ha továbbra is nulla, az állapotpanel számai segítenek a hiba azonosításában.
- **Ha a jelzés hiányzik**, ellenőrizd a telepített verziót, a Tampermonkey webhely-hozzáférését és a [felhasználói szkriptek futtatási engedélyét](https://www.tampermonkey.net/faq.php?ext=dhdg&q=Q209). Ezután nyisd meg új lapon a terméket.

## A rendezés megjegyzése

Az 1.2.0 verziótól a script minden választáskor elmenti a rendezési módot a Tampermonkey tárhelyére. A következő termékoldalon automatikusan alkalmazza, másik Árukereső-aldomainen is. Az **Ár szállítással együtt** beállítás is megmarad. A változtatáshoz elég másik rendezést választani.

A script csak a módot menti. Távolság szerinti rendezésnél az oldal külön kérheti a kiindulási helyet. Frissítéskor a Tampermonkey kérheti a két új tárhelyművelet (`GM_getValue`, `GM_setValue`) engedélyezését.

## Készlet és számláló

Az 1.4.0 verziótól a lista csak az egyértelműen raktáron lévő ajánlatokat mutatja. A várható szállítási idő önmagában nem igazolja a készletet. A script az ajánlat azonosítóját, illetve a bolt és az ár egyezését használja a másolatok felismeréséhez. Az azonos árú, különböző boltok megmaradnak.

A gomb a szűrés utáni darabszámot jelzi. Koppints rá a betöltött sorok, az egyedi ajánlatok és a készleten lévő ajánlatok számához.

## Rendezés

A **Boltok és árak** résznél nyisd meg a **Rendezés** menüt.

- **Olcsók elöl** - a termék ára alapján rendez.
- **Ár szállítással együtt** - összeadja a termék árát és a megadott vagy becsült szállítási díjat. Az eredmény minden ajánlat mellett megjelenik. Mobilon külön gombbal is bekapcsolhatod.
- Az eredeti értékelési, készlet- és távolsági rendezés továbbra is elérhető. Külön blokkok összevonásakor a script az oldalon elérhető adatokból számol, ezért ezek a sorrendek közelítőek lehetnek.

## Szállítási díjak mobilon

Az 1.6.1 verzió a kártyákhoz tartozó díjmezőket és a szállítási részleteket is ellenőrzi. Ha a raktáron lévő ajánlatok közül legalább egynél hiányzik a díj mobilon, egyszer megpróbálja lekérni ugyanennek a terméknek az asztali nézetét. A Tampermonkey ehhez kérheti a `GM_xmlhttpRequest` engedélyt. A kérés kizárólag az aktuális Árukereső-domainre megy, sütik és URL-paraméterek nélkül.

A script azonos ár és egyező ajánlat- vagy boltazonosító, illetve boltnév alapján párosít. A feltüntetett szállítási díj elsőbbséget kap. Egy technikai mezőben szereplő nulla vagy a díjmentes személyes átvétel önmagában nem jelent ingyenes kiszállítást. A lekérés állapota és a párosított díjak száma az **Egy lista** panelen látható. Ha a böngésző ismét mobilnézetet kap, vagy a lekérés nem sikerül, az **Egy lista** panelen láthatod az eredményt. Az **Újrakeresés** újraindítja a lekérést.

## Mi történik, ha hiányzik a szállítási díj?

Az 1.5.0 verzió a raktáron lévő, egyedi ajánlatok ismert szállítási díjait átlagolja, majd egész forintra kerekít. A kifejezetten ingyenes szállítás 0 Ft-tal szerepel az átlagban. Egyetlen ismert díj esetén az az érték lesz a becslés alapja. A becsült díjak nem kerülnek vissza az átlagba.

A kártya első sorában a **Becsült végösszeg** felirat mellett látszik a becsült szállítási díj és a számításhoz használt díjak száma. Az **Ár + szállítás** rendezés ezt a végösszeget használja. Azonos összegnél a megadott díjú ajánlat kerül előre.

| Termékár | Szállítás | Végösszeg |
| ---: | ---: | ---: |
| 3 900 Ft | nincs megadva | kb. 5 400 Ft |
| 4 790 Ft | 1 490 Ft | 6 280 Ft |
| 5 260 Ft | 1 100 Ft | 6 360 Ft |
| 4 430 Ft | 1 910 Ft | 6 340 Ft |

A példában a három ismert díj átlaga 1 500 Ft. Ha csak egy ajánlat van raktáron, a kártya ezt külön jelzi. Ha egyik boltnál sem sikerül díjat kiolvasni, a script jelzi, hogy nem tud becsülni, és a termékárat mutatja. Ilyenkor az **Ár + szállítás** mód is termékár szerint rendez.

## Hatókör és frissítések

A script a termékoldalra már betöltött ajánlatokat rendezi, és az oldal változásakor újraszámolja a sorrendet. A kategórialistákat nem módosítja. A tényleges díj függhet a címtől, az átvételi módtól és a kosár tartalmától. Rendelés előtt ellenőrizd a bolt végösszegét.

A számítás helyben, a böngészőben történik. A díjak ellenőrzéséhez csak az Árukeresőt használja. A Tampermonkey a saját frissítési beállításai szerint a GitHub `main` ágáról ellenőrizheti az új verziókat.
