window.CONCENTRACION_DATA = {
  "meta": {
    "name": "SuitConcentracion",
    "app": "Concentración",
    "tagline": "Respira. Enfoca. Escucha.",
    "version": "1.0"
  },
  "goals": [
    {
      "id": "focus",
      "name": "Concentración",
      "color": "#22d3ee",
      "image": "img/concentracion.png",
      "desc": "Enfoque, estudio y claridad mental.",
      "audio": "focus14"
    },
    {
      "id": "relax",
      "name": "Relajación",
      "color": "#60a5fa",
      "image": "img/relajacion.png",
      "desc": "Bajar revoluciones y soltar tensión.",
      "audio": "relax"
    },
    {
      "id": "sleep",
      "name": "Sueño",
      "color": "#818cf8",
      "image": "img/sueno.png",
      "desc": "Preparar el cuerpo para dormir.",
      "audio": "sleep"
    },
    {
      "id": "energy",
      "name": "Energía",
      "color": "#f59e0b",
      "image": "img/energia.png",
      "desc": "Despertar y activar el foco.",
      "audio": "energy"
    },
    {
      "id": "balance",
      "name": "Equilibrio",
      "color": "#34d399",
      "image": "img/equilibrio.png",
      "desc": "Coherencia y calma sostenida.",
      "audio": "balance"
    },
    {
      "id": "vitality",
      "name": "Vitalidad",
      "color": "#fb7185",
      "image": "img/vitalidad.png",
      "desc": "Relajación profunda y salud pélvica.",
      "audio": "vitality"
    }
  ],
  "audioPresets": [
    {
      "id": "focus14",
      "goal": "focus",
      "name": "Beta baja 14 Hz",
      "base": 528,
      "beat": 14,
      "desc": "Enfoque sostenido, estudio y memoria de trabajo.",
      "evidence": "Uso común en audios de enfoque; la evidencia es mixta."
    },
    {
      "id": "focus40",
      "goal": "focus",
      "name": "Gamma 40 Hz",
      "base": 528,
      "beat": 40,
      "desc": "Memoria y enfoque cognitivo.",
      "evidence": "Evidencia preliminar en memoria y cognición; no es tratamiento."
    },
    {
      "id": "relax",
      "goal": "relax",
      "name": "Alpha 10 Hz",
      "base": 432,
      "beat": 10,
      "desc": "Relajación alerta y calma.",
      "evidence": "Asociado a relajación; la respuesta varía por persona."
    },
    {
      "id": "sleep",
      "goal": "sleep",
      "name": "Delta 2.5 Hz",
      "base": 174,
      "beat": 2.5,
      "desc": "Sueño profundo y descanso.",
      "evidence": "Uso tradicional para dormir; no sustituye higiene del sueño."
    },
    {
      "id": "energy",
      "goal": "energy",
      "name": "Beta media 20 Hz",
      "base": 320,
      "beat": 20,
      "desc": "Energía y motivación.",
      "evidence": "Uso común para activación; la evidencia es limitada."
    },
    {
      "id": "balance",
      "goal": "balance",
      "name": "Coherencia 10 Hz",
      "base": 432,
      "beat": 10,
      "desc": "Equilibrio del sistema nervioso.",
      "evidence": "La coherencia cardíaca tiene respaldo clínico; el pulso binaural es un apoyo."
    },
    {
      "id": "vitality",
      "goal": "vitality",
      "name": "417 Hz + Theta 6 Hz",
      "base": 417,
      "beat": 6,
      "desc": "Vitalidad y relajación pélvica.",
      "evidence": "Frecuencia Solfeggio de tradición holística; evidencia clínica limitada."
    }
  ],
  "protocols": [
    {
      "id": "sigh",
      "name": "Suspiro fisiológico",
      "expert": "Dr. Andrew Huberman",
      "category": "Neurociencia",
      "purpose": "Reducción inmediata del estrés y activación del sistema parasimpático.",
      "science": "Una doble inhalación por la nariz seguida de una exhalación larga por la boca ayuda a reiniciar el ritmo respiratorio y bajar la activación.",
      "warning": "",
      "custom": false,
      "levels": {
        "beginner": {
          "cycles": 4,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala por la nariz",
              "seconds": 2,
              "scale": 0.88
            },
            {
              "type": "inhale",
              "label": "Inhala corto",
              "seconds": 1,
              "scale": 1.08
            },
            {
              "type": "exhale",
              "label": "Exhala largo por la boca",
              "seconds": 6,
              "scale": 0.62
            },
            {
              "type": "rest",
              "label": "Pausa",
              "seconds": 1,
              "scale": 0.62
            }
          ]
        },
        "intermediate": {
          "cycles": 5,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala por la nariz",
              "seconds": 2,
              "scale": 0.88
            },
            {
              "type": "inhale",
              "label": "Inhala corto",
              "seconds": 1,
              "scale": 1.08
            },
            {
              "type": "exhale",
              "label": "Exhala largo por la boca",
              "seconds": 7,
              "scale": 0.62
            },
            {
              "type": "rest",
              "label": "Pausa",
              "seconds": 1,
              "scale": 0.62
            }
          ]
        },
        "advanced": {
          "cycles": 6,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala por la nariz",
              "seconds": 2,
              "scale": 0.88
            },
            {
              "type": "inhale",
              "label": "Inhala corto",
              "seconds": 1,
              "scale": 1.08
            },
            {
              "type": "exhale",
              "label": "Exhala largo por la boca",
              "seconds": 8,
              "scale": 0.62
            },
            {
              "type": "rest",
              "label": "Pausa",
              "seconds": 1,
              "scale": 0.62
            }
          ]
        }
      }
    },
    {
      "id": "box",
      "name": "Respiración cuadrada",
      "expert": "Mark Divine / Navy SEALs",
      "category": "Enfoque bajo presión",
      "purpose": "Enfoque extremo, control bajo presión y claridad mental.",
      "science": "Cuatro tiempos iguales (inhalar, sostener, exhalar, sostener) estabilizan el ritmo y dan una estructura simple para volver al centro.",
      "warning": "",
      "custom": false,
      "levels": {
        "beginner": {
          "cycles": 4,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala",
              "seconds": 4
            },
            {
              "type": "hold",
              "label": "Sostén",
              "seconds": 4
            },
            {
              "type": "exhale",
              "label": "Exhala",
              "seconds": 4
            },
            {
              "type": "hold",
              "label": "Sostén",
              "seconds": 4
            }
          ]
        },
        "intermediate": {
          "cycles": 4,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala",
              "seconds": 6
            },
            {
              "type": "hold",
              "label": "Sostén",
              "seconds": 6
            },
            {
              "type": "exhale",
              "label": "Exhala",
              "seconds": 6
            },
            {
              "type": "hold",
              "label": "Sostén",
              "seconds": 6
            }
          ]
        },
        "advanced": {
          "cycles": 3,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala",
              "seconds": 8
            },
            {
              "type": "hold",
              "label": "Sostén",
              "seconds": 8
            },
            {
              "type": "exhale",
              "label": "Exhala",
              "seconds": 8
            },
            {
              "type": "hold",
              "label": "Sostén",
              "seconds": 8
            }
          ]
        }
      }
    },
    {
      "id": "478",
      "name": "Respiración 4-7-8",
      "expert": "Dr. Andrew Weil",
      "category": "Sueño y ansiedad",
      "purpose": "Inducción al sueño profundo y manejo de ansiedad.",
      "science": "Inhalar 4, sostener 7 y exhalar 8 alarga la exhalación, lo que favorece la relajación y baja el ritmo cardíaco.",
      "warning": "",
      "custom": false,
      "levels": {
        "beginner": {
          "cycles": 4,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala",
              "seconds": 4
            },
            {
              "type": "hold",
              "label": "Sostén",
              "seconds": 7
            },
            {
              "type": "exhale",
              "label": "Exhala",
              "seconds": 8
            },
            {
              "type": "rest",
              "label": "Pausa",
              "seconds": 0.5
            }
          ]
        },
        "intermediate": {
          "cycles": 4,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala",
              "seconds": 4
            },
            {
              "type": "hold",
              "label": "Sostén",
              "seconds": 8
            },
            {
              "type": "exhale",
              "label": "Exhala",
              "seconds": 10
            },
            {
              "type": "rest",
              "label": "Pausa",
              "seconds": 0.5
            }
          ]
        },
        "advanced": {
          "cycles": 4,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala",
              "seconds": 5
            },
            {
              "type": "hold",
              "label": "Sostén",
              "seconds": 8
            },
            {
              "type": "exhale",
              "label": "Exhala",
              "seconds": 10
            },
            {
              "type": "rest",
              "label": "Pausa",
              "seconds": 0.5
            }
          ]
        }
      }
    },
    {
      "id": "coherence",
      "name": "Coherencia cardíaca",
      "expert": "HeartMath Institute",
      "category": "HRV y equilibrio",
      "purpose": "Equilibrio del sistema nervioso y variabilidad de la frecuencia cardíaca (HRV).",
      "science": "Respirar a unos 5.5 segundos por ciclo (inhala y exhala sin pausas) se asocia con mayor coherencia cardíaca y calma sostenida.",
      "warning": "",
      "custom": false,
      "levels": {
        "beginner": {
          "cycles": 6,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala",
              "seconds": 5
            },
            {
              "type": "exhale",
              "label": "Exhala",
              "seconds": 5
            }
          ]
        },
        "intermediate": {
          "cycles": 8,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala",
              "seconds": 5.5
            },
            {
              "type": "exhale",
              "label": "Exhala",
              "seconds": 5.5
            }
          ]
        },
        "advanced": {
          "cycles": 8,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala",
              "seconds": 6
            },
            {
              "type": "exhale",
              "label": "Exhala",
              "seconds": 6
            }
          ]
        }
      }
    },
    {
      "id": "wimhof",
      "name": "Respiración energizante",
      "expert": "Wim Hof (adaptada y segura)",
      "category": "Energía y enfoque",
      "purpose": "Energía, alcalinización y enfoque.",
      "science": "Respiraciones rítmicas profundas seguidas de una retención y una inhalación de recuperación. La adaptación reduce el volumen y prioriza la seguridad.",
      "warning": "Practica siempre sentado o acostado. Nunca en el agua, manejando, de pie ni si tienes condiciones cardiovasculares sin supervisión médica.",
      "custom": false,
      "levels": {
        "beginner": {
          "breaths": 20,
          "hold": 15,
          "recovery": 15,
          "rounds": 1
        },
        "intermediate": {
          "breaths": 30,
          "hold": 15,
          "recovery": 15,
          "rounds": 2
        },
        "advanced": {
          "breaths": 30,
          "hold": 20,
          "recovery": 15,
          "rounds": 3
        }
      }
    },
    {
      "id": "pelvic",
      "name": "Respiración pélvica",
      "expert": "Fisioterapia pélvica",
      "category": "Salud pélvica y vitalidad",
      "purpose": "Mejora de circulación pélvica, control y vitalidad sexual.",
      "science": "Inhalación diafragmática relajando el suelo pélvico y exhalación lenta con una contracción suave tipo Kegel. La clave es la suavidad, no la fuerza.",
      "warning": "Si sientes dolor o molestia, detente. No sustituye una valoración de fisioterapia pélvica.",
      "custom": false,
      "levels": {
        "beginner": {
          "cycles": 6,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala y relaja",
              "seconds": 4
            },
            {
              "type": "exhale",
              "label": "Exhala + contrae suave",
              "seconds": 6
            }
          ]
        },
        "intermediate": {
          "cycles": 8,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala y relaja",
              "seconds": 5
            },
            {
              "type": "exhale",
              "label": "Exhala + contrae suave",
              "seconds": 7
            }
          ]
        },
        "advanced": {
          "cycles": 8,
          "phases": [
            {
              "type": "inhale",
              "label": "Inhala y relaja",
              "seconds": 6
            },
            {
              "type": "exhale",
              "label": "Exhala + contrae suave",
              "seconds": 8
            }
          ]
        }
      }
    },
    {
      "id": "custom",
      "name": "Modo personalizado",
      "expert": "Tu propio ritmo",
      "category": "A tu medida",
      "purpose": "Configura tus propios tiempos y número de ciclos.",
      "science": "Elige tiempos cómodos y sostenibles. Si te marea o te falta el aire, acorta las pausas y vuelve a un patrón más suave.",
      "warning": "",
      "custom": true,
      "levels": {}
    }
  ],
  "education": [
    {
      "title": "Respiración nasal",
      "text": "La nariz filtra, calienta y humidifica el aire. Además, la respiración nasal favorece la producción de óxido nítrico, que ayuda a dilatar los vasos y mejorar el intercambio de oxígeno. Por eso las técnicas piden inhalar por la nariz."
    },
    {
      "title": "Nervio vago y exhalaciones largas",
      "text": "El nervio vago conecta el cerebro con órganos como el corazón y los pulmones. Las exhalaciones lentas y largas activan la rama parasimpática: el cuerpo baja el ritmo cardíaco, relaja la digestión y pasa de alerta a calma."
    },
    {
      "title": "Pulsos binaurales",
      "text": "Se reproducen dos tonos ligeramente distintos, uno en cada oído. El cerebro percibe la diferencia como un pulso (por ejemplo, 10 Hz). Se usa con audífonos. Es una herramienta de bienestar; la evidencia varía según la frecuencia y la persona."
    },
    {
      "title": "Evidencia clínica vs tradición",
      "text": "La coherencia cardíaca y ciertas frecuencias Gamma (40 Hz) tienen líneas de investigación clínica, aunque no son tratamientos. Las frecuencias Solfeggio (417 Hz) son tradiciones holísticas con evidencia limitada. Úsalas como apoyo, no como cura."
    },
    {
      "title": "Aviso médico",
      "text": "Esta app es una herramienta de bienestar y no sustituye consejo médico profesional. Si tienes ansiedad, problemas cardíacos, respiratorios, embarazo, epilepsia o cualquier condición, consulta a un profesional antes de practicar. Si te marea, te falta el aire o sientes molestia, detente."
    }
  ]
};
