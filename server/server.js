import config from "./src/config/config.js";
import app from "./src/app.js";
import connectDB from "./src/config/db.js";


const startServer = async () => {

    await connectDB()

    app.listen(config.PORT, (req, res) => {
        console.log("Server running on port 3000");
    })

}



startServer()