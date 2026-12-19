import app from './index.js'
import dotenv from 'dotenv'
dotenv.config();



const PORT = process.env.PORT



app.listen(PORT, (req,res)=>{
    console.log(`Server is listining at port ${PORT}`);
})