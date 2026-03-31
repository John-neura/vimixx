// 1. Conexión a Supabase
const supabaseUrl = 'https://nuwxkoxkveycbsqwlkcp.supabase.co';
const supabaseKey = 'sb_publishable_7-cuJnUoRxlSy-7IzrZgmg_XkSn5BXO';
const { createClient } = supabase;
const supabaseClient = createClient(supabaseUrl, supabaseKey);

// 🔥 NUEVO: almacenar players
let players = [];

// 🔥 NUEVO: cargar API de YouTube
let tag = document.createElement('script');
tag.src = "https://www.youtube.com/iframe_api";
document.body.appendChild(tag);

// 2. Mostrar formulario de admin
document.getElementById("btnAdmin").addEventListener("click", function () {
  document.getElementById("form_admin").style.display = "block";
});

// 3. Cerrar formulario
document.getElementById("cerrar_admin").addEventListener("click", () => {
  document.getElementById("form_admin").style.display = "none";
});

// 4. Login
document.getElementById("form_admin").addEventListener("submit", async function (event) {
  event.preventDefault();

  const correo = document.querySelector('input[name="correo"]').value;
  const clave = document.querySelector('input[name="clave"]').value;

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email: correo,
    password: clave
  });

  if (error) {
    alert("Credenciales incorrectas");
  } else {
    document.getElementById("formulario").style.display = "block";
    document.getElementById("form_admin").style.display = "none";
  }
});

// 5. Insertar URL
document.getElementById("formulario").addEventListener("submit", async function (event) {
  event.preventDefault();

  const url = document.getElementById("videoUrl").value;
  const embedUrl = transformarUrl(url);

  if (embedUrl) {
    const { data, error } = await supabaseClient
      .from('videos')
      .insert([{ url: url, titulo: "" }]);

    if (error) {
      alert("Error al subir a Supabase");
      console.error(error);
    } else {
      alert("Video subido");
      document.getElementById("videoUrl").value = "";
      cargarVideos();
    }
  } else {
    alert("URL no válida o no es de YouTube.");
  }
});

// 6. Transformar URL (🔥 ahora soporta shorts)
function transformarUrl(url) {
  const regExp = /^.*(?:youtu.be\/|youtube\.com\/watch\?v=|youtube\.com\/shorts\/)([^#&?]*).*/;
  const match = url.match(regExp);

  return match && match[1].length === 11
    ? `https://www.youtube.com/embed/${match[1]}`
    : null;
}

// 7. Mostrar videos
async function cargarVideos() {
  const { data, error } = await supabaseClient
    .from('videos')
    .select('*')
    .order('created_at', { ascending: false });

  const contenedor = document.getElementById("videos");
  contenedor.innerHTML = "";

  players = []; // 🔥 limpiar players anteriores

  if (error) {
    console.error("Error cargando videos:", error);
    return;
  }

  if (data.length === 0) {
    contenedor.innerHTML = "<p>No hay videos aún.</p>";
    return;
  }

  data.forEach(video => {
    const embedUrl = transformarUrl(video.url);

    if (embedUrl) {
      const div = document.createElement("div");
      contenedor.appendChild(div);

      const videoId = embedUrl.split("/embed/")[1];

      const player = new YT.Player(div, {
        height: "650",
        width: "350",
        videoId: videoId,
        playerVars: {
          autoplay: 0,
          controls: 1
        },
        events: {
          onReady: (event) => {
            players.push(event.target);
          }
        }
      });
    }
  });
}

// 8. Scroll inteligente (autoplay / autopause)
window.addEventListener("scroll", () => {
  players.forEach(player => {
    const iframe = player.getIframe();
    const rect = iframe.getBoundingClientRect();

    const visible = rect.top >= 0 && rect.bottom <= window.innerHeight;

    if (visible) {
      player.playVideo();
    } else {
      player.pauseVideo();
    }
  });
});

// 9. Inicial
cargarVideos();