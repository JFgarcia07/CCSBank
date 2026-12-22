<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { DESCRIPCIONES, itemsNavegacion } from '@/lib/navegacion'
import { useAuthStore } from '@/stores/auth'
import logo from '@/assets/logo-ccs-color-600.webp'

const auth = useAuthStore()

/** Atajos a cada sección (los mismos del menú), con el nombre de su grupo. */
const atajos = computed(() =>
  itemsNavegacion(auth.esStaff, auth.rol === 'ADMIN')
    .filter((item) => item.id !== 'inicio' && item.ruta)
    .map((item) => ({ ...item, grupo: item.grupo ?? 'Resumen' })),
)

/**
 * Los atajos se reparten en una elipse alrededor del escudo, empezando arriba y en el sentido del reloj.
 * x e y son porcentajes del recuadro (el escudo queda en el 50 %, 50 %).
 */
const RADIO_X = 40
const RADIO_Y = 38
const nodos = computed(() =>
  atajos.value.map((a, i) => {
    const ang = (i / atajos.value.length) * 2 * Math.PI - Math.PI / 2
    return {
      ...a,
      estilo: {
        '--x': `${(50 + RADIO_X * Math.cos(ang)).toFixed(2)}%`,
        '--y': `${(50 + RADIO_Y * Math.sin(ang)).toFixed(2)}%`,
      },
    }
  }),
)

const etiquetaRol = computed(
  () => ({ ALUMNO: 'Alumno', MAESTRO: 'Maestro', ADMIN: 'Administrador' })[auth.rol ?? 'ALUMNO'],
)
</script>

<template>
  <div class="inicio">
    <header class="cabecera-inicio">
      <p class="chip">{{ etiquetaRol }} · Carné {{ auth.usuario?.carne }}</p>
      <h1 class="saludo">Hola, {{ auth.usuario?.nombre }}</h1>
      <p class="lema">
        La economía del aula de Calvary School: trabajas, ganas y aprendes a administrar tu dinero.
      </p>
    </header>

    <nav class="marco" aria-label="Atajos">
      <div class="rueda">
        <div class="pieza">
          <span class="aro" aria-hidden="true" />
          <img :src="logo" alt="Escudo de Calvary Christian School" class="logo" width="360" height="360" />
        </div>

        <ul class="nodos">
          <li v-for="n in nodos" :key="n.id" class="nodo" :style="n.estilo">
            <RouterLink :to="{ name: n.ruta }" class="atajo">
              <svg viewBox="0 0 24 24" class="atajo-icono" aria-hidden="true"><path :d="n.icono" /></svg>
              <span class="atajo-texto">
                <small class="grupo">{{ n.grupo }}</small>
                <strong>{{ n.etiqueta }}</strong>
                <small>{{ DESCRIPCIONES[n.id] }}</small>
              </span>
            </RouterLink>
          </li>
        </ul>
      </div>
    </nav>
  </div>
</template>

<style scoped>
.inicio {
  display: flex;
  flex-direction: column;
  gap: 28px;
  max-width: 1180px;
  margin: 0 auto;
}

/* ───── Cabecera ───── */
.cabecera-inicio {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding-top: 8px;
  text-align: center;
}

.chip {
  margin: 0 0 4px;
  padding: 5px 14px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-azul-2);
  background: var(--color-crema);
  border: 1px solid var(--color-acento);
  border-radius: 999px;
}

.saludo {
  margin: 0;
  font-family: var(--fuente-titulo);
  font-size: clamp(1.9rem, 4vw, 2.8rem);
  line-height: 1.1;
  color: var(--color-azul-2);
}

.lema {
  max-width: 52ch;
  margin: 0;
  font-size: 1rem;
  line-height: 1.55;
  color: var(--color-texto-suave);
}

/* ───── Escudo grande con los atajos en círculo ───── */
.marco {
  container-type: inline-size;
  padding-bottom: 24px;
}

.rueda {
  position: relative;
  aspect-ratio: 1.55;
  background: radial-gradient(ellipse at 50% 50%, #ffffff 0%, rgba(246, 241, 230, 0.7) 40%, transparent 70%);
}

.pieza {
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  place-items: center;
  width: clamp(220px, 30%, 340px);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
}

.aro {
  position: absolute;
  width: 112%;
  aspect-ratio: 1;
  border: 1.5px dashed rgba(201, 168, 119, 0.85);
  border-radius: 50%;
}

.logo {
  position: relative;
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 1;
}

.nodos {
  padding: 0;
  margin: 0;
  list-style: none;
}

.nodo {
  position: absolute;
  top: var(--y);
  left: var(--x);
  width: clamp(170px, 20%, 230px);
  transform: translate(-50%, -50%);
}

/* ───── Atajos ───── */
.atajo {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  color: var(--color-texto);
  text-decoration: none;
  background: var(--color-superficie);
  border: 1px solid var(--color-borde);
  border-top: 3px solid var(--color-acento);
  border-radius: var(--radio-md);
  box-shadow: var(--sombra-sm);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.atajo:hover,
.atajo:focus-visible {
  box-shadow: var(--sombra-md);
  transform: translateY(-2px);
}

.atajo-icono {
  flex: none;
  width: 40px;
  height: 40px;
  padding: 9px;
  fill: none;
  stroke: var(--color-azul-2);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  background: var(--color-crema);
  border-radius: 12px;
}

.atajo-texto {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.atajo-texto small {
  font-size: 0.82rem;
  color: var(--color-texto-suave);
}

.atajo-texto .grupo {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-acento-texto);
}

/* ───── Recuadro angosto (tableta y celular): el escudo arriba y los atajos en lista ───── */
@container (max-width: 940px) {
  .rueda {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
    aspect-ratio: auto;
    background: none;
  }

  .pieza {
    position: relative;
    top: auto;
    left: auto;
    grid-column: 1 / -1;
    width: min(70cqw, 320px);
    justify-self: center;
    margin: 4px 0 12px;
    transform: none;
  }

  .nodos {
    display: contents;
  }

  .nodo {
    position: static;
    width: auto;
    transform: none;
  }
}

@container (max-width: 560px) {
  .rueda {
    grid-template-columns: 1fr;
  }
}
</style>
