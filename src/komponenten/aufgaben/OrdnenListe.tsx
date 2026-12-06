import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { BruchAnzeige } from "../BruchAnzeige";

// Drag & drop ordering. Works with mouse, finger and keyboard:
// Tab to a card, Leertaste to pick it up, ← / → to move, Leertaste to drop.

interface Props {
  zahlen: string[];
  /** current order: positions in "zahlen" */
  reihenfolge: number[];
  richtung: "aufsteigend" | "absteigend";
  gesperrt: boolean;
  onAenderung: (reihenfolge: number[]) => void;
}

const id = (i: number) => `z${i}`;
const index = (s: string | number) => Number(String(s).slice(1));

function Karte({ i, text, gesperrt }: { i: number; text: string; gesperrt: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: id(i), disabled: gesperrt });
  return (
    <li
      ref={setNodeRef}
      className={`ordnen-karte${isDragging ? " ordnen-karte-zieht" : ""}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-roledescription="verschiebbare Karte"
      aria-label={`Zahl ${text}`}
    >
      <BruchAnzeige text={text} gross />
    </li>
  );
}

export function OrdnenListe({ zahlen, reihenfolge, richtung, gesperrt, onAenderung }: Props) {
  const sensoren = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const position = (s: string | number) => reihenfolge.indexOf(index(s)) + 1;
  const ansagen: Announcements = {
    onDragStart: ({ active }) => `Karte ${zahlen[index(active.id)]} aufgenommen. Position ${position(active.id)} von ${zahlen.length}.`,
    onDragOver: ({ active, over }) => (over ? `Karte ${zahlen[index(active.id)]} ist jetzt auf Position ${position(over.id)}.` : ""),
    onDragEnd: ({ active, over }) => (over ? `Karte ${zahlen[index(active.id)]} auf Position ${position(over.id)} abgelegt.` : "Abgelegt."),
    onDragCancel: ({ active }) => `Verschieben abgebrochen. Karte ${zahlen[index(active.id)]} ist zurück an ihrem Platz.`,
  };

  function ende({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const von = reihenfolge.indexOf(index(active.id));
    const nach = reihenfolge.indexOf(index(over.id));
    onAenderung(arrayMove(reihenfolge, von, nach));
  }

  return (
    <div className="ordnen">
      <p className="hinweis ordnen-hilfe">
        Ziehe die Karten in die richtige Reihenfolge. Mit der Tastatur: Karte auswählen, Leertaste drücken,
        mit den Pfeiltasten verschieben und wieder Leertaste drücken.
      </p>
      <div className="ordnen-richtung" aria-hidden="true">
        <span>{richtung === "aufsteigend" ? "kleinste Zahl" : "größte Zahl"}</span>
        <span>{richtung === "aufsteigend" ? "größte Zahl" : "kleinste Zahl"}</span>
      </div>
      <DndContext
        sensors={sensoren}
        collisionDetection={closestCenter}
        onDragEnd={ende}
        accessibility={{
          announcements: ansagen,
          screenReaderInstructions: {
            draggable: "Leertaste drücken, um die Karte aufzunehmen. Mit den Pfeiltasten verschieben, mit Leertaste ablegen, mit Escape abbrechen.",
          },
        }}
      >
        <SortableContext items={reihenfolge.map(id)} strategy={rectSortingStrategy}>
          <ol className="ordnen-liste" aria-label={`Zahlen ${richtung === "aufsteigend" ? "von klein nach groß" : "von groß nach klein"} ordnen`}>
            {reihenfolge.map((i) => (
              <Karte key={id(i)} i={i} text={zahlen[i]} gesperrt={gesperrt} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </div>
  );
}
