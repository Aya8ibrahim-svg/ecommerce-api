const mongoose=require("mongoose")
const Wishlist=require("../models/Wishlist")

describe("wishlist tests",()=>{
    test("accepts valid data",async()=>{
        const wishlist=new Wishlist({
            user:new mongoose.Types.ObjectId(),
            products:[
                new mongoose.Types.ObjectId(),
                new mongoose.Types.ObjectId()
            ]
        })
        await expect(wishlist.validate()).resolves.toBeUndefined()
    })

    test("rejects missing user",async()=>{
        const wishlist=new Wishlist({
            products:[]
        })
        await expect(wishlist.validate()).rejects.toThrow()
    })

    test("accepts empty products array",async()=>{
        const wishlist=new Wishlist({
            user:new mongoose.Types.ObjectId(),
            products:[]
        })
        await expect(wishlist.validate()).resolves.toBeUndefined()
    })

    test("accepts wishlist without products field",async()=>{
        const wishlist=new Wishlist({
            user:new mongoose.Types.ObjectId()
        })
        await expect(wishlist.validate()).resolves.toBeUndefined()
    })

    test("rejects invalid user ObjectId",async()=>{
        const wishlist=new Wishlist({
            user:"invalid-id"
        })
        await expect(wishlist.validate()).rejects.toThrow()
    })

    test("rejects invalid product ObjectId",async()=>{
        const wishlist=new Wishlist({
            user:new mongoose.Types.ObjectId(),
            products:["invalid-id"]
        })
        await expect(wishlist.validate()).rejects.toThrow()
    })
    test("rejects duplicate user", async()=>{
    const userId=new mongoose.Types.ObjectId()
    const firstWishlist=new Wishlist({
        user:userId,
        products:[]
    })
    const secondWishlist=new Wishlist({
        user:userId,
        products:[]
    })
    await firstWishlist.save()
    await expect(secondWishlist.save()).rejects.toThrow()
    })
})
