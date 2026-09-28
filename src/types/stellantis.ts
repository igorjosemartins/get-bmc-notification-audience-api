// e.g. "2026-09-29T22:00:00.000Z"
export type IsoDateString = `${number}-${number}-${number}T${number}:${number}:${number}.${number}Z`;

export type ContactData = {
  actividad_id?: number;
  nombre: string;
  apellido: string;
  telefono: string;
  marca: string;
  localidad: string;
  provincia: string;
  fecha: IsoDateString;
}

export type StellantisData = {
  data: ContactData[];
}
