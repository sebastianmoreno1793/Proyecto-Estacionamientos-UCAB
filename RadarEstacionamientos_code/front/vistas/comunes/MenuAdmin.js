"use client";
// @PANTALLA Admin Puestos › Botones Puestos, Garita, Edificios, Catálogo NRC e Incidencias (arriba de las pantallas de administración)
// @PANTALLA Admin Garita › Botones Puestos, Garita, Edificios, Catálogo NRC e Incidencias (arriba de las pantallas de administración)
// @PANTALLA Admin Edificios › Botones Puestos, Garita, Edificios, Catálogo NRC e Incidencias (arriba de las pantallas de administración)
// @PANTALLA Admin Incidencias › Botones Puestos, Garita, Edificios, Catálogo NRC, Incidencias y Reportes (arriba de las pantallas de administración)
// @PANTALLA Admin Reportes › Botones Puestos, Garita, Edificios, Catálogo NRC, Incidencias y Reportes (arriba de las pantallas de administración)

// Administración (D-007 v2): un solo título y chips para moverse entre sus partes, en vez de
// páginas sueltas con textos de explicación. Solo la ve el administrador.
import Link from "next/link";
import { usePathname } from "next/navigation";

const PARTES = [
  { href: "/admin/puestos", texto: "Puestos" }, // HU 5.4
  { href: "/admin/garita", texto: "Garita" }, // HU 3.1, 3.2 y 4.1
  { href: "/admin/edificios", texto: "Edificios" }, // HU 6.1
  { href: "/admin/nrc", texto: "Catálogo NRC" }, // HU 2.5
  { href: "/admin/incidencias", texto: "Incidencias" }, // HU 9.2, 9.3 y 9.4
  { href: "/admin/reportes", texto: "Reportes" }, // HU 10.2 y 10.3
];

// Muestra los chips de Administración y marca la página actual.
// Va arriba de las páginas /admin; solo lo ve el administrador.
export default function MenuAdmin() {
  const ruta = usePathname();
  return (
    <nav className="chips" aria-label="Administración">
      {PARTES.map((p) => (
        <Link key={p.href} href={p.href} className="chip" aria-current={ruta === p.href ? "page" : undefined}>
          {p.texto}
        </Link>
      ))}
    </nav>
  );
}
