const express = require("express");
const app = express();
const socket = require("socket.io");
const { Chess } = require("chess.js");
const http = require("http");
const path = require("path");

app.use(express.urlencoded({extended:true}));
app.use(express.json());

const server = http.createServer(app);
const io = socket(server);

const chess = new Chess();
const players = {};
let CurrentPlayer = "W";

app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));
app.get("/",(req,res)=>{
    res.render("index");
})

io.on("connection", (uniquesocket)=>{
    if(!players.white){
        players.white = uniquesocket.id;
        uniquesocket.emit("playerRole", "w");
    } else if(!players.black){
        players.black = uniquesocket.id;
        uniquesocket.emit("playerRole", "b");
    } else{
        uniquesocket.emit("spectatorRole");
    }

    uniquesocket.emit("boardState", chess.fen());
    
    uniquesocket.on("disconnect",()=>{
        if(uniquesocket.id === players.white){
            delete players.white;
        } else if (uniquesocket.id === players.black){
            delete players.black;
        }
    });

    uniquesocket.on("move", (move)=>{
        try{
            if(chess.turn() === "w" && uniquesocket.id !== players.white ){
                return;
            }
            if(chess.turn() === "b" && uniquesocket.id !== players.black ){
                return;
            }

            const result = chess.move(move);
            if(result){
                CurrentPlayer = chess.turn();
                io.emit("move", move);
                io.emit("boardState", chess.fen());
            } else{
                uniquesocket.emit("invalidMove", move);
            }
        }
        catch(err){
            uniquesocket.emit("InvalidMove: ", move)
        }
    })
})
server.listen(3000);