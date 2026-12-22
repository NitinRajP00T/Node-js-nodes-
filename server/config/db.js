import mongoose from "mongoose";
import dotenv from "dotenv"

dotenv.config();
const ConnectDB=async()=>{

    try{
       const conn=mongoose.connect(process.env.MONGO_URL);
       console.log("mongo server is running ")

    }catch(err){
         console.log("Mongo server not working  ")
    }
}

export default ConnectDB;   