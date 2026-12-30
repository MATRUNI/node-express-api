import mongoose from "mongoose";
import APIConfig from "../models/API_Config.js"
import API from "../models/API.js";

export const getById = async (id)=>{
    const data = await APIConfig.findById(id);

    if (!data) {
        throw Object.assign(new Error("Not found."), {
            statusCode: 404
        });
    }

    return data;
}

export async function createAPI (config,details,username)
{
    const session = await mongoose.startSession();
    try 
    {
        let result;
        await session.withTransaction(async()=>{
            const id = new mongoose.Types.ObjectId();
            const configCreate = await APIConfig.create([{_id:id,...config}],{session});
            const detailsCreate = await API.create([{_id:id,developer:username,...details}],{session});
            result = {
                config: configCreate[0],
                details: detailsCreate[0]
            }
        });
        return {
            success: true,
            data: result
        }
    } 
    finally
    {
        await session.endSession()
    }
}

export const setAPIConfig = async (config,id)=>{
    const {title} = config
    const apiconfog = new APIConfig(config)

    try {
        const [data] = await Promise.all([
            API.findById(id),
            apiconfog.validate()
        ])
        
        if( !data || !title.includes(data.name))
        {
            return {success:false,message:"API doesn't exist"}
        }

        const [creation,updation] = await Promise.all([
            APIConfig.create({_id:id,...config}),
            API.updateOne({_id:id},{$set:{hasConfig:true}})
        ]);
        return {success:true,data:creation}
    } catch (error) {
        return {success:false,message:"Validation error",error}
    }
}