export type ContactData = {
  actividad_id?: number;
  nombre: string;
  apellido: string;
  telefono: string;
  marca: string;
  localidad: string;
  provincia: string;
  fecha: string;
}

export type StellantisData = {
  data: ContactData[];
}
