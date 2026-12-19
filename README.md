# Árukereső - Egyetlen ajánlatlista

Az Árukereső termékoldalain egyetlen listában láthatod a kiemelt, a helyben megvásárolható és a többi bolti ajánlatot. A kiemelés nem ad előnyt a rendezésben. Az ismétlődő ajánlat csak egyszer jelenik meg.

[![Telepítés Tampermonkey-val](https://img.shields.io/badge/Tampermonkey-Telep%C3%ADt%C3%A9s-146c43?style=for-the-badge)](https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/main/Arukereso-EgyLista.user.js)

**[Közvetlen telepítés](https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/main/Arukereso-EgyLista.user.js)** · [Forráskód](./Arukereso-EgyLista.user.js) · [Kipróbálás az Árukeresőn](https://bluetooth-adapter.arukereso.hu/tp-link/ub500-plus-p1126653598/)

## Telepítés

1. Telepítsd a [Tampermonkey böngészőbővítményt](https://www.tampermonkey.net/), ha még nincs fent.
2. Kattints a **[Közvetlen telepítés](https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/main/Arukereso-EgyLista.user.js)** linkre, majd a Tampermonkey ablakában erősítsd meg a telepítést vagy a frissítést.
3. Töltsd újra a már megnyitott Árukereső-termékoldalakat.

### Ha a „Script Installation” köztes oldalon maradsz

Először nézd meg a Tampermonkey vezérlőpultján, hogy szerepel-e már az **Árukereső - Egyetlen ajánlatlista** az engedélyezett scriptek között. Ha az 1.2.0 vagy újabb verzió már ott van, zárd be a köztes lapot és frissítsd a termékoldalt.

**Telepítés URL-ről** - A Tampermonkey vezérlőpultján nyisd meg a **Segédprogramok / Utilities** lapot. Az **Install from URL** mezőbe másold az alábbi címet, majd indítsd el és erősítsd meg a telepítést.

```text
https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/main/Arukereso-EgyLista.user.js
```

**Kézi telepítés** - Nyisd meg a [GitHub forráskódot](./Arukereso-EgyLista.user.js), és másold ki a teljes fájlt a **Copy raw file** gombbal. A Tampermonkey szerkesztőjében nyisd meg a korábbi példányt, vagy hozz létre új scriptet. Cseréld le a teljes tartalmat, mentsd el, majd töltsd újra a termékoldalt. Csak egy példány maradjon engedélyezve.

Chrome-ban ellenőrizd a bővítmény adatlapján a felhasználói szkriptek engedélyezését is. [Tampermonkey útmutató](https://www.tampermonkey.net/faq.php?ext=dhdg&q=Q209)

## A rendezés megjegyzése

Az 1.2.0 verziótól a script minden választáskor elmenti a rendezési módot a Tampermonkey tárhelyére. A következő termékoldalon automatikusan alkalmazza, másik Árukereső-aldomainen is. Az **Ár szállítással együtt** beállítás is megmarad. A változtatáshoz elég másik rendezést választani.

A script csak a módot menti. Távolság szerinti rendezésnél az oldal külön kérheti a kiindulási helyet. Frissítéskor a Tampermonkey kérheti a két új tárhelyművelet (`GM_getValue`, `GM_setValue`) engedélyezését.

## Rendezés

A **Boltok és árak** résznél nyisd meg a **Rendezés** menüt.

- **Olcsók elöl** - a termék ára alapján rendez.
- **Ár szállítással együtt** - összeadja a termék árát és a feltüntetett szállítási díjat. Az eredmény minden ajánlat mellett megjelenik. Mobilon külön gombbal is bekapcsolhatod.
- Az eredeti értékelési, készlet- és távolsági rendezés továbbra is elérhető. Külön blokkok összevonásakor a script az oldalon elérhető adatokból számol, ezért ezek a sorrendek közelítőek lehetnek.

## Mi történik, ha hiányzik a szállítási díj?

A script a termék árát alsó határként használja. Az ilyen ajánlat a közös listában marad, és külön jelzést kap. Azonos összegnél az ismert végösszeg kerül előre.

| Termékár | Szállítás | Rendezés szállítással |
| ---: | ---: | ---: |
| 3 900 Ft | ismeretlen | legalább 3 900 Ft |
| 4 790 Ft | 1 490 Ft | 6 280 Ft |
| 5 260 Ft | 1 100 Ft | 6 360 Ft |
| 4 430 Ft | 1 990 Ft | 6 420 Ft |

A példában az első ajánlat **2 380 Ft alatti szállítással** olcsóbb a legjobb ismert végösszegnél. A script ezt a határt is kiírja. A kifejezetten ingyenes szállítás 0 Ft-tal számít.

## Hatókör és frissítések

A script a termékoldalra már betöltött ajánlatokat rendezi, és az oldal változásakor újraszámolja a sorrendet. A kategórialistákat nem módosítja. A tényleges díj függhet a címtől, az átvételi módtól és a kosár tartalmától. Rendelés előtt ellenőrizd a bolt végösszegét.

A számítás helyben, a böngészőben történik. A script nem küld adatot külső szolgáltatásnak. A Tampermonkey a saját frissítési beállításai szerint a GitHub `main` ágáról ellenőrizheti az új verziókat.
