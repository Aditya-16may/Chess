const socket = io();
const chess = new Chess();
const boardElement = document.getElementById("chessboard");

let draggedPiece = null;
let sourceSquare = null;
let playerRole = null;

const renderBoard = ()=>{
    let board = chess.board();
    boardElement.innerHTML = "";

    if (playerRole === "b") {
        board = board.slice().reverse().map(row => row.slice().reverse());
    }

    board.forEach((row, rowindex)=>{
        row.forEach((square, squareindex)=>{
            const actualRow = playerRole === "b" ? 7 - rowindex : rowindex;
            const actualCol = playerRole === "b" ? 7 - squareindex : squareindex;

            const squareELement = document.createElement("div");
            squareELement.classList.add("square", (rowindex + squareindex) % 2 === 0? "light":"dark");
            squareELement.dataset.row = actualRow;
            squareELement.dataset.column = actualCol;

            if(square){
                const pieceElement = document.createElement("div");
                pieceElement.classList.add("piece", square.color === "w" ? "white": "black");
                pieceElement.innerText = getPieceUnicode(square);
                pieceElement.draggable = playerRole === square.color && chess.turn() === playerRole;

                pieceElement.addEventListener("dragstart",(e)=>{
                    if(pieceElement.draggable){
                        draggedPiece = pieceElement;
                        sourceSquare = {row : actualRow, col: actualCol};

                        e.dataTransfer.setData("text/plain","");
                    }

                });

                pieceElement.addEventListener("dragend", (e)=>{
                    draggedPiece = null;
                    sourceSquare = null;
                });
                squareELement.appendChild(pieceElement);
            }

            squareELement.addEventListener("dragover", (e)=>{
                e.preventDefault();
            })
            squareELement.addEventListener("drop", (e)=>{
                e.preventDefault();
                if(draggedPiece){
                    const targetSquare = {
                        row : Number(squareELement.dataset.row),
                        col : Number(squareELement.dataset.column)
                    }
                    handleMove(sourceSquare, targetSquare);
                }
            })
            boardElement.appendChild(squareELement);
        });
        
    });

}

const handleMove = (source, target)=>{
    const move = {
        from : `${String.fromCharCode(97 + source.col)}${8-source.row}`,
        to : `${String.fromCharCode(97 + target.col)}${8-target.row}`,
        promotion : "q"
    }

    socket.emit("move", move);
}

const getPieceUnicode = (piece)=>{
    const unicodePieces ={
        K: "♔",  // King
        Q: "♕",  // Queen
        R: "♖",  // Rook
        B: "♗",  // Bishop
        N: "♘",  // Knight
        P: "♙",  // Pawn
        k: "♚",  // King
        q: "♛",  // Queen
        r: "♜",  // Rook
        b: "♝",  // Bishop
        n: "♞",  // Knight
        p: "♟"   // Pawn
    }
    const key = piece.color === "w" ? piece.type.toUpperCase() : piece.type.toLowerCase();
    return unicodePieces[key] || "";
}

socket.on("playerRole", (role)=>{
    playerRole = role;
    renderBoard()
})

socket.on("spectatorRole", ()=>{
    playerRole = null;
    renderBoard();
})
socket.on("boardState", (fen)=>{
    chess.load(fen)
    renderBoard();
})
socket.on("move", (move)=>{
    chess.move(move)
    renderBoard();
})
renderBoard();
