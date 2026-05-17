let socketIo = null

function setIo(io) {
  socketIo = io
}

function getSocketIo() {
  return socketIo
}

module.exports = {
  setIo,
  getSocketIo,
}
