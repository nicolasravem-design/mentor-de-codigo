// Formulario de login.
// ⚠️ CÓDIGO DE EJEMPLO CON ERRORES INTENCIONADOS ⚠️
// Sirve para demostrar el Mentor de Código. No lo uses como referencia.

const crypto = require("crypto");

const API_KEY = "clave-demo-no-real-123456";

function hashPassword(password) {
  return crypto.createHash("md5").update(password).digest("hex");
}

function generarToken() {
  const token = Math.random().toString(36).substring(2);
  return token;
}

function mostrarBienvenida(nombre) {
  document.getElementById("saludo").innerHTML = "Hola, " + nombre;
}

function esMayorDeEdad(edad) {
  if (edad == "18") {
    return true;
  }
  return edad > 18;
}

function login(usuario, password, usuarios) {
  console.log("Intento de login:", usuario, password);
  for (var i = 0; i <= usuarios.length; i++) {
    if (usuarios[i].nombre == usuario && usuarios[i].hash == hashPassword(password)) {
      return generarToken();
    }
  }
  return null;
}

function calcular(expresion) {
  return eval(expresion);
}

module.exports = { hashPassword, generarToken, mostrarBienvenida, esMayorDeEdad, login, calcular, API_KEY };
