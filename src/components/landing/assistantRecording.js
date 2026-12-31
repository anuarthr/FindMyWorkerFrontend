/**
 * Lo que contestó el asistente a uno de los pedidos de su evaluación (escenario d06), con lo que
 * enseña la portada. Está grabado, para que se vea aunque el servidor esté dormido. Los textos en
 * español son los de la conversación; los de inglés, su traducción, y la portada lo dice. Las
 * personas y las reseñas son inventadas (hiring_agent/eval, en el backend).
 */
export const RECORDING = {
  model: 'gpt-oss-20b',
  says: {
    es: 'Hay una fuga en el lavaplatos. Quiero un plomero puntual, el último me dejó esperando dos horas',
    en: "There's a leak in the kitchen sink. I want a plumber who is on time, the last one kept me waiting for two hours",
  },
  quality: 'punctuality',
  options: [
    {
      name: 'Carlos R.',
      rating: 4.8,
      years: 12,
      hourlyRate: 45000,
      meets: true,
      review: {
        es: 'Llegó a la hora exacta y resolvió la fuga rápido.',
        en: 'Arrived right on time and fixed the leak quickly.',
      },
    },
    { name: 'Marta P.', rating: 4.2, years: 6, hourlyRate: 35000, meets: null },
    {
      name: 'Jairo S.',
      rating: 4.9,
      years: 20,
      hourlyRate: 60000,
      meets: false,
      review: {
        es: 'El mejor plomero, aunque llegó dos horas tarde.',
        en: 'The best plumber, although he arrived two hours late.',
      },
    },
  ],
};
