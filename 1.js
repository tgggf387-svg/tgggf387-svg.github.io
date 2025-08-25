function colorTipo(tipo) {
    switch(tipo) {
        case 'anime': return 'tipo-anime';
        case 'serie': return 'tipo-serie';
        case 'pelicula': return 'tipo-pelicula';
        case 'libro': return 'tipo-libro';
        default: return '';
    }
}

// Menú desplegable
document.getElementById('menuBtn').addEventListener('click', function(e) {
    e.stopPropagation();
    const opciones = document.getElementById('menuOpciones');
    opciones.style.display = opciones.style.display === 'block' ? 'none' : 'block';
});
document.addEventListener('click', function() {
    document.getElementById('menuOpciones').style.display = 'none';
});

// Guardar tipo seleccionado por menú
let tipoSeleccionado = null;
document.querySelectorAll('#menuOpciones button[data-tipo]').forEach(btn => {
    btn.addEventListener('click', function(e) {
        tipoSeleccionado = this.getAttribute('data-tipo');
        document.getElementById('menuOpciones').style.display = 'none';
        document.getElementById('busqueda').focus();
    });
});

// Guardar estado en localStorage
function guardarEstado(tipo, id, estado, data) {
    let lista = JSON.parse(localStorage.getItem('vistos')) || [];
    lista = lista.filter(item => !(item.tipo === tipo && item.id === id));
    if (estado === 'visto' || estado === 'transcurso') {
        lista.push({ tipo, id, estado, data });
    }
    localStorage.setItem('vistos', JSON.stringify(lista));
}

// Mostrar guardados
document.getElementById('verGuardados').addEventListener('click', function(e) {
    e.stopPropagation();
    document.getElementById('menuOpciones').style.display = 'none';
    const resultados = document.getElementById('resultados');
    resultados.innerHTML = "";
    const lista = JSON.parse(localStorage.getItem('vistos')) || [];
    if (lista.length === 0) {
        resultados.innerHTML = "No hay elementos marcados como visto o en transcurso.";
        return;
    }
    lista.forEach(item => {
        resultados.innerHTML += `
            <div class="resultado-item" data-tipo="${item.tipo}" data-id="${item.id}">
                <span class="tipo-label ${colorTipo(item.tipo)}">${item.tipo.toUpperCase()}</span>
                ${item.data.imagen ? `<img src="${item.data.imagen}" alt="Portada" style="width:150px;"><br>` : ''}
                <strong>${item.data.titulo}</strong>
                <div class="estado">
                    <span>${item.estado === 'visto' ? 'Visto' : 'En transcurso'}</span>
                </div>
            </div>
        `;
    });
});

// Búsqueda automática sin especificar tipo
document.getElementById('busquedaForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const query = document.getElementById('busqueda').value.trim();
    const resultados = document.getElementById('resultados');
    resultados.innerHTML = "";
    if (!query) {
        resultados.innerHTML = "Por favor, escribe algo para buscar.";
        return;
    }

    const tipos = tipoSeleccionado ? [tipoSeleccionado] : ['anime', 'pelicula', 'serie', 'libro'];

    for (const tipo of tipos) {
        if (tipo === "anime") {
            // AniList API (mostrar solo si hay imagen)
            const url = 'https://graphql.anilist.co';
            const queryGraphQL = `
            query ($search: String) {
              Media(search: $search, type: ANIME) {
                id
                title { romaji english native }
                coverImage { large }
                relations {
                  edges {
                    relationType(version: 2)
                    node { title { romaji } type }
                  }
                }
                description(asHtml: false)
              }
            }`;
            const variables = { search: query };
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({ query: queryGraphQL, variables })
            });
            const data = await response.json();
            if (data.data && data.data.Media) {
                const anime = data.data.Media;
                // ⬇️ Filtro: solo renderizar si existe coverImage.large
                if (anime.coverImage && anime.coverImage.large) {
                    resultados.innerHTML += `
                        <div class="resultado-item" data-tipo="anime" data-id="${anime.id}">
                            <span class="tipo-label ${colorTipo('anime')}">ANIME</span>
                            <img src="${anime.coverImage.large}" alt="Portada" style="width:150px;"><br>
                            <button class="toggle-info">Ver información</button>
                            <div class="info-detalle" style="display:none;">
                                <strong>${anime.title.romaji}</strong>
                                <div>${anime.description || ''}</div>
                                <h4>Relaciones:</h4>
                                <ul>
                                    ${anime.relations.edges.map(rel => `<li>${rel.relationType}: ${rel.node.title.romaji} (${rel.node.type})</li>`).join('')}
                                </ul>
                            </div>
                            <div class="estado">
                                <label><input type="radio" name="estado-anime-${anime.id}" value="visto"> Visto</label>
                                <label><input type="radio" name="estado-anime-${anime.id}" value="novisto"> No visto</label>
                                <label><input type="radio" name="estado-anime-${anime.id}" value="transcurso"> En transcurso</label>
                            </div>
                        </div>
                    `;
                }
            }
        } else if (tipo === "pelicula" || tipo === "serie") {
            // TMDb API (filtrar resultados sin poster)
            const apiKey = "4ace9f215cc6e4c51808cfeecb3c1cdf";
            const mediaType = tipo === "pelicula" ? "movie" : "tv";
            const url = `https://api.themoviedb.org/3/search/${mediaType}?api_key=${apiKey}&language=es-ES&query=${encodeURIComponent(query)}`;
            const response = await fetch(url);
            const data = await response.json();
            if (data.results && data.results.length > 0) {
                data.results
                    .filter(item => !!item.poster_path) // ⬅️ Solo con imagen
                    .forEach(item => {
                        const imagen = `https://image.tmdb.org/t/p/w300${item.poster_path}`;
                        resultados.innerHTML += `
                            <div class="resultado-item" data-tipo="${tipo}" data-id="${item.id}">
                                <span class="tipo-label ${colorTipo(tipo)}">${tipo.toUpperCase()}</span>
                                <img src="${imagen}" alt="Portada" style="width:150px;"><br>
                                <button class="toggle-info">Ver información</button>
                                <div class="info-detalle" style="display:none;">
                                    <strong>${item.title || item.name}</strong>
                                    <div>${item.overview || 'Sin descripción.'}</div>
                                </div>
                                <div class="estado">
                                    <label><input type="radio" name="estado-${tipo}-${item.id}" value="visto"> Visto</label>
                                    <label><input type="radio" name="estado-${tipo}-${item.id}" value="novisto"> No visto</label>
                                    <label><input type="radio" name="estado-${tipo}-${item.id}" value="transcurso"> En transcurso</label>
                                </div>
                            </div>
                        `;
                    });
            }
        } else if (tipo === "libro") {
            // Open Library API (filtrar sin portada)
            const url = `https://openlibrary.org/search.json?title=${encodeURIComponent(query)}`;
            const response = await fetch(url);
            const data = await response.json();
            if (data.docs && data.docs.length > 0) {
                data.docs
                    .filter(libro => !!libro.cover_i) // ⬅️ Solo con imagen
                    .forEach(libro => {
                        resultados.innerHTML += `
                            <div class="resultado-item" data-tipo="libro" data-id="${libro.key}">
                                <span class="tipo-label ${colorTipo('libro')}">LIBRO</span>
                                <div style="width:150px;height:225px;display:flex;align-items:center;justify-content:center;">
                                    <img src="https://covers.openlibrary.org/b/id/${libro.cover_i}-M.jpg" alt="Portada" style="max-width:100%;max-height:100%;">
                                </div>
                                <button class="toggle-info">Ver información</button>
                                <div class="info-detalle" style="display:none;">
                                    <strong>${libro.title}</strong><br>
                                    Autor: ${libro.author_name ? libro.author_name.join(', ') : 'Desconocido'}<br>
                                    Año: ${libro.first_publish_year || 'Desconocido'}
                                </div>
                                <div class="estado">
                                    <label><input type="radio" name="estado-libro-${libro.key}" value="visto"> Visto</label>
                                    <label><input type="radio" name="estado-libro-${libro.key}" value="novisto"> No visto</label>
                                    <label><input type="radio" name="estado-libro-${libro.key}" value="transcurso"> En transcurso</label>
                                </div>
                            </div>
                        `;
                    });
            }
        }
    }

    // Botón para mostrar/ocultar información
    document.querySelectorAll('.toggle-info').forEach(btn => {
        btn.addEventListener('click', function() {
            const info = this.nextElementSibling;
            info.style.display = info.style.display === 'none' ? 'block' : 'none';
        });
    });

    // Guardar estado al marcar radio
    document.querySelectorAll('.estado input[type="radio"]').forEach(radio => {
        radio.addEventListener('change', function() {
            const item = this.closest('.resultado-item');
            const tipo = item.getAttribute('data-tipo');
            const id = item.getAttribute('data-id');
            const estado = this.value;
            // Recopila datos básicos para mostrar en guardados
            let data = {};
            const img = item.querySelector('img');
            data.imagen = img ? img.src : '';
            data.titulo = item.querySelector('strong') ? item.querySelector('strong').textContent : '';
            guardarEstado(tipo, id, estado, data);
        });
    });
});

// Reiniciar la app al hacer clic en el logo
document.querySelector('.logo').addEventListener('click', function() {
    location.reload();
});
