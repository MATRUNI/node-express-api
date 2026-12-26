import { Server } from 'socket.io'
import { allowedOrigins } from '../utils/cors.js';
let  io;
export function initSocket(httpServer)
{
    io = new Server(httpServer,{
        cors:{
            origin: allowedOrigins,
            credentials:true
        }
    })
    return io;
}

export function getIO()
{
    if(!io)
    {
        throw new Error("Socket.io has not been initialized.")
    }
    return io;
}