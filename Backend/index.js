import express from 'express'

const app = express();

app.use(express.json());

app.get('/health', (req, res)=>{
    res.json({
        success :"true",
        "Message" : "Server connected successfully"
    })
})

export default app;