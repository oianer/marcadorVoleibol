# Spec Delta

## ADDED Requirements

### Requirement: Mensaje al compartir el enlace para seguir
Al compartir el enlace para seguir un partido, el texto MUST ser «Sigue el partido », los nombres de los dos equipos, «: » y el enlace. En el diálogo «Compartir el partido», «Cerrar» MUST ir centrado.

#### Scenario: WhatsApp
- **WHEN** se comparte por WhatsApp el enlace para seguir el partido entre Rotamos y Gasteiz
- **THEN** el mensaje es «Sigue el partido Rotamos – Gasteiz: https://marcador.rotamos.es/…», con el enlace una sola vez

#### Scenario: Cerrar
- **WHEN** se abre «Compartir el partido»
- **THEN** «Cerrar» está centrado al pie del diálogo
