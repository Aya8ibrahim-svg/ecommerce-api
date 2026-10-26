const mongoose=require("mongoose")
const OTP=require("../models/OTP.model")

describe("OTP Tests",()=>{
    test("valid OTP",async()=>{
        const otp=new OTP({
            email:"test@example.com",
            otp:"123456",
            expriesAt:new Date()
        })
        await expect(otp.validate()).resolves.toBeUndefined()
    })

    test("missing email",async()=>{
        const otp=new OTP({
            otp:"123456",
            expriesAt:new Date()
        })
        await expect(otp.validate()).rejects.toThrow()
    })

    test("missing otp",async()=>{
        const otp=new OTP({
            email:"test@example.com",
            expriesAt:new Date()
        })
        await expect(otp.validate()).rejects.toThrow()
    })

    test("missing expriesAt",async()=>{
        const otp=new OTP({
            email:"test@example.com",
            otp:"123456"
        })
        await expect(otp.validate()).rejects.toThrow()
    })

    test("optional userDate",async()=>{
        const otp=new OTP({
            email:"test@example.com",
            otp:"123456",
            expriesAt:new Date(),
            userDate:{username:"Yara"}
        })
        await expect(otp.validate()).resolves.toBeUndefined()
    })

    test("without userDate",async()=>{
        const otp=new OTP({
            email:"test@example.com",
            otp:"123456",
            expriesAt:new Date()
        })
        await expect(otp.validate()).resolves.toBeUndefined()
    })

    test("stores userDate correctly",async()=>{
        const userData={username:"Yara"}
        const otp=new OTP({
            email:"test@example.com",
            otp:"123456",
            expriesAt:new Date(),
            userDate:userData
        })
        await expect(otp.validate()).resolves.toBeUndefined()
        expect(otp.userDate).toEqual(userData)
    })
})