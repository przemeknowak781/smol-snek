# Specyfikacja Rozwoju: Nature Explorer 3D

## 1. Analiza Luki Architektonicznej
Bieżąca implementacja (kod źródłowy) wykazuje rozbieżności względem założeń początkowych zdefiniowanych w strukturze agentów (`AGENTS.md` i plikach podrzędnych). 

* **Fizyka i Kolizje (`physics.md`):** Całkowity brak implementacji. Zależność `@react-three/rapier` nie figuruje w `package.json`, a środowisko nie posiada zdefiniowanych ciał fizycznych (RigidBodies).
* **Materiały PBR (`materials.md`):** Drzewa i teren wykorzystują podstawowe komponenty `meshStandardMaterial` bazujące na zunifikowanych kolorach i kolorowaniu wierzchołków (vertex colors). Brakuje map dyfuzyjnych, normalnych, chropowatości oraz zjawiska rozpraszania podpowierzchniowego (Subsurface Scattering).
* **Post-processing i Optymalizacja (`polish.md`):** Scena nie wykorzystuje technik Level of Detail (LOD) dla obiektów geometrycznych, a rurociąg renderowania pozbawiony jest efektów wolumetrycznych i cieniowania przestrzeni ekranu (SSAO).

## 2. Krytyczne Poprawki i Optymalizacje Wydajnościowe

### 2.1. Zarządzanie Instancjami i Frustum Culling
Obecna implementacja `GrassField.jsx` generuje instancje wewnątrz jednej struktury `InstancedMesh`. Przy skalowaniu do dziesiątek tysięcy źdźbeł trawy (zgodnie z wymogami 60 FPS), karta graficzna będzie przetwarzać geometrię znajdującą się poza polem widzenia kamery (Frustum).
* **Rozwiązanie:** Należy zaimplementować podział przestrzenny (np. Quadtree lub Chunking). Należy podzielić teren na mniejsze sekcje (sektory `InstancedMesh`), co pozwoli silnikowi Three.js na efektywne odrzucanie niewidocznych sektorów na etapie CPU (Frustum Culling), drastycznie redukując liczbę wywołań rysowania (draw calls) i przetwarzanych trójkątów.

### 2.2. Optymalizacja Map Cieni
Statyczne przypisanie `shadow-mapSize={[2048, 2048]}` przy obszernych kamerach kierunkowych (`shadow-camera-left={-18}` itp.) prowadzi do utraty ostrości cieni (aliasing) lub spadków wydajności.
* **Rozwiązanie:** Implementacja kaskadowych map cieni (Cascaded Shadow Maps - CSM) lub zacieśnienie bryły widzenia światła wokół aktywnego obszaru kamery gracza. Opcjonalnie wykorzystanie `ContactShadows` można zastąpić wypalanymi teksturami AO dla statycznego terenu.

### 2.3. Geometria Terenu
Modyfikacja geometrii terenu za pomocą `terrain.attributes.position.setY()` na etapie inicjalizacji CPU sprawdza się w małej skali, jednak blokuje dynamiczne manipulacje i skalowalność.
* **Rozwiązanie:** Przeniesienie generowania wysokości terenu bezpośrednio do Vertex Shadera z wykorzystaniem tekstur przemieszczeń (Displacement Maps) generowanych np. szumem Perlina/Simplex w zewnętrznym narzędziu lub teksturze.

## 3. Udoskonalenia Renderowania i Realizmu

### 3.1. Zaawansowane Shadery Flory
Obecny shader wiatru opiera się na prostych funkcjach trygonometrycznych. Realistyczne środowiska wymagają złożonej dystrybucji częstotliwości wiatru.
* **Implementacja:** Wprowadzenie tekstury szumu (Noise Texture) przemieszczającej się w czasie po koordynatach UV w globalnej przestrzeni świata. Funkcja w shaderze trawy powinna pobierać wartość szumu w punkcie przestrzeni `worldPosition.xz`, aby generować realistyczne fale wiatru przetaczające się przez łąkę (Gusts).

### 3.2. PBR i Mikrodetale
* **Kora Drzew (`ProceduralTree.jsx`):** Wymaga nałożenia asynchronicznie ładowanych map PBR. Ze względu na proceduralny charakter (CylinderGeometry), konieczna jest poprawna parametryzacja koordynatów UV wzdłuż gałęzi.
* **Teren (`Terrain.jsx`):** Należy wdrożyć technikę Texture Splatting. Używając kanałów RGB tekstury kontrolnej (Splat Map), shader terenu płynnie wymiesza do 4 różnych map PBR (ziemia, trawa, skała, mech) w zależności od wysokości i nachylenia terenu.

### 3.3. Post-Processing Cinematic Pipeline
Dodanie biblioteki `@react-three/postprocessing` w celu implementacji:
* **N8AO (SSAO oparte na wektorach normalnych):** Znacząco pogłębi wizualną gęstość trawy i cieniowania między liśćmi.
* **Tone Mapping (ACES Filmic):** Korekta krzywej tonalnej zapobiegnie przepaleniom (clipping) w jasnych obszarach oświetlonych przez słońce.
* **Depth of Field (DoF):** Dynamiczna głębia ostrości sprzężona z pozycją punktu centralnego ekranu.

## 4. Nowe Funkcje Interaktywne

### 4.1. System Fizyki i Nawigacji
Konieczna instalacja `@react-three/rapier`. 
* **Zarządzanie kolizjami:** Teren powinien zostać zaimportowany do fizyki jako `RigidBody` typu `fixed` z kształtem `Heightfield` lub `Trimesh`. Pnie drzew (branches o grubości powyżej określonego progu) powinny otrzymać kolidery walcowe (Cylinder colliders).
* **Kontroler Postaci:** Implementacja kinematycznego kontrolera postaci (KinematicCharacterController) reagującego na grawitację i nachylenie terenu.

### 4.2. Reaktywna Flora (Deformacja Geometrii)
Zakładając implementację interakcji opisanej w `init.md`, trawa musi reagować na obecność gracza.
* **Architektura Rozwiązania:** Przekazanie do instancjowanego materiału trawy wektora trójwymiarowego (uniform `vec3 uPlayerPosition`) oraz promienia wpływu (uniform `float uInteractionRadius`).
* **Vertex Shader Logic:** Obliczenie odległości `dist = distance(instanceWorldPosition, uPlayerPosition)`. Dla `dist < uInteractionRadius`, aplikowany jest wektor odepchnięcia (Push Vector) od punktu centralnego gracza, deformujący źdźbła ku ziemi przy użyciu krzywej wygładzającej (np. `smoothstep`).

## 5. Aktualizacja Zależności
Dodatkowe pakiety konieczne do realizacji powyższej specyfikacji:
```json
{
  "dependencies": {
    "@react-three/rapier": "^1.2.1",
    "@react-three/postprocessing": "^2.16.2",
    "zustand": "^4.5.2",
    "simplex-noise": "^4.0.1"
  }
}



Oto szczegółowa specyfikacja techniczna dotycząca przebudowy systemów geometrii i animacji w projekcie Nature Explorer 3D. Dokument koncentruje się na przejściu z prostych modeli matematycznych na zaawansowane algorytmy stochastyczne i organiczne.Specyfikacja Udoskonaleń: Geometria i Animacja Organiczna1. Architektura Geometrii Terenu (Fractal Brownian Motion)Obecna metoda sumowania fal sinusoidalnych (sampleTerrainHeight) tworzy krajobraz zbyt regularny i "sztuczny". Należy wdrożyć wielowarstwowy szum fraktalny.1.1. Implementacja fBm (Fractal Brownian Motion)Algorytm: Zastąpienie sinusów funkcją szumu Simplex lub Perlin z wykorzystaniem oktaw. Każda kolejna oktawa powinna mieć wyższą częstotliwość i niższą amplitudę (persystencja).Erozja termiczna: Wprowadzenie prostego pasywnego algorytmu wygładzania nachyleń, który symuluje osadzanie się materiału u podstawy wzniesień, co nada wzgórzom naturalny, "osiadły" profil.1.2. Technologia Vertex DisplacementPrzeniesienie obliczeń wysokości z procesora (JS) do Vertex Shadera. Pozwoli to na zwiększenie gęstości siatki terenu bez obciążania wątku głównego aplikacji.2. Realizm Flory: Modelowanie BezszwoweAktualne drzewa budowane z CylinderGeometry posiadają widoczne łączenia i są idealnie proste, co przeczy naturze.2.1. Seamless Branching (Siatka Ciągła)Custom BufferGeometry: Zamiast niezależnych segmentów, należy generować pojedynczy bufor wierzchołków dla całego szkieletu drzewa.Interpolacja promienia: Zastosowanie krzywych Catmull-Rom do wygładzania przejść między segmentami oraz nieliniowe zwężanie gałęzi ku końcom.2.2. Algorytm Space ColonizationPrzejście z prostej rekurencji na algorytm kolonizacji przestrzeni. Metoda ta symuluje wzrost gałęzi w kierunku wolnych zasobów (światła), co skutkuje unikalnymi, asymetrycznymi sylwetkami drzew, niemożliwymi do uzyskania prostym systemem L.3. Naturalny System Animacji: Flow FieldsAnimacja oparta na globalnym czasie (uTime) powoduje, że wszystkie rośliny poruszają się synchronicznie. Realizm wymaga turbulencji przestrzennych.3.1. Przestrzenne Pola Przepływu (Wind Flow Fields)Tekstura Szumu 2D: Wprowadzenie tekstury szumu typu "tileable", która przesuwa się nad światem gry. Wartość szumu w danym punkcie worldPosition.xz określa siłę i kierunek chwilowego porywu wiatru.Stochastyka porywów: Zastosowanie funkcji smoothstep do mapowania szumu na siłę wiatru, co stworzy efekt "ciszy przed porywem".3.2. Hierarchia Ruchu (Skeletal Sway)Faza i Amplituda: Wykorzystanie kolorów wierzchołków (Vertex Colors) do zdefiniowania wag animacji.Kanał R: Ruch pnia (niska częstotliwość, mała amplituda).Kanał G: Ruch gałęzi średnich.Kanał B: Drgania liści (wysoka częstotliwość, efekt mikro-drgań przy końcówkach).4. Interaktywność: Deformacja GeometriiRealizm interaktywny wymaga, aby flora reagowała na fizyczną obecność gracza w scenie.4.1. Bending Vertex ShaderPrzekazanie pozycji gracza jako uniform vec3 uPlayerPosition do materiałów trawy i liści.W Vertex Shaderze: obliczenie wektora odpychania. Jeśli dystans między wierzchołkiem a graczem jest mniejszy niż zdefiniowany promień, wierzchołek jest przesuwany w dół i na zewnątrz, symulując deptanie roślinności.5. Tabela Porównawcza i Cele TechniczneElementStan ObecnyCel ProjektowyGeometria TerenuSuma 3 sinusówSzum fBm (min. 4 oktawy)Łączenia GałęziNakładające się cylindryJednolita siatka BufferGeometryProfil WzrostuSztywna rekurencjaSpace Colonization / L-System organicznyRuch WiatruGlobalny sinusPrzestrzenne pole szumu (Flow Field)Reakcja na graczaBrakProceduralne ugięcie (Vertex Displacement)