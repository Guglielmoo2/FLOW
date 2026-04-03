# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Product

FLOW è un ecosistema con due app distinte:
- **App utente** — ricerca eventi, scoperta e interazioni
- **App manager** — creazione eventi, pubblicazione e analytics

## Architecture

- Frontend già prototipato (non modificare senza chiedere)
- Backend da strutturare
- Database PostgreSQL multi-tenant
- `tenant_id` obbligatorio in tutti i dati manager/content
- Gli eventi vengono pubblicati dal manager e mostrati nell'app utente

## Coding Rules

- Non rompere il frontend esistente senza chiedere prima
- Preferisci modifiche piccole e incrementali
- Prima analizza, poi proponi, poi implementa
- Mantieni separati dominio utente e dominio manager
- Nessun accesso diretto ai dati sensibili senza passare da API/permessi
- Quando tocchi SQL, proponi sempre: migration + indici + note di rollback

## Priority Flows

1. Login manager
2. Create event
3. Publish event
4. Feed eventi app utente
5. Search e filtri
