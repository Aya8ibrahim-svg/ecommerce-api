const mongoose=require("mongoose")
const Cart=require("../models/Cart")

describe("Cart Tests",()=>{
    const validUser=()=>new mongoose.Types.ObjectId()
    const validProduct=()=>new mongoose.Types.ObjectId()
    const validItem={
        product:validProduct(),
        name:"Phone",
        quantity:2,
        price:100,
        image:"phone.jpg"
    }

    test("valid cart",async()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{...validItem}]
        })
        await expect(cart.validate()).resolves.toBeUndefined()
    })

    test("missing user",async()=>{
        const cart=new Cart({items:[{...validItem}]})
        await expect(cart.validate()).rejects.toThrow()
    })

    test("empty items",async()=>{
        const cart=new Cart({user:validUser(),items:[]})
        await expect(cart.validate()).resolves.toBeUndefined()
    })

    test("missing product",async()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{name:"Phone",quantity:2,price:100,image:"phone.jpg"}]
        })
        await expect(cart.validate()).rejects.toThrow()
    })

    test("missing name",async()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{product:validProduct(),quantity:2,price:100,image:"phone.jpg"}]
        })
        await expect(cart.validate()).rejects.toThrow()
    })

    test("missing quantity",async()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{...validItem,quantity:undefined}]
        })
        await expect(cart.validate()).rejects.toThrow()
    })

    test("quantity less than 1",async()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{...validItem,quantity:0}]
        })
        await expect(cart.validate()).rejects.toThrow()
    })

    test("quantity is not integer",async()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{...validItem,quantity:1.5}]
        })
        await expect(cart.validate()).rejects.toThrow()
    })

    test("missing price",async()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{...validItem,price:undefined}]
        })
        await expect(cart.validate()).rejects.toThrow()
    })

    test("negative price",async()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{...validItem,price:-10}]
        })
        await expect(cart.validate()).rejects.toThrow()
    })

    test("missing image",async()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{...validItem,image:undefined}]
        })
        await expect(cart.validate()).rejects.toThrow()
    })

    test("trim name and image",async()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{...validItem,name:"  Phone  ",image:"  phone.jpg  "}]
        })
        await cart.validate()
        expect(cart.items[0].name).toBe("Phone")
        expect(cart.items[0].image).toBe("phone.jpg")
    })

    test("uppercase and trim coupon code",async()=>{
        const cart=new Cart({
            user:validUser(),
            coupon:{code:" save10 ",discountType:"percentage",discountValue:10}
        })
        await cart.validate()
        expect(cart.coupon.code).toBe("SAVE10")
    })

    test("invalid discount type",async()=>{
        const cart=new Cart({
            user:validUser(),
            coupon:{code:"TEST",discountType:"invalid",discountValue:10}
        })
        await expect(cart.validate()).rejects.toThrow()
    })

    test("negative discount value",async()=>{
        const cart=new Cart({
            user:validUser(),
            coupon:{code:"TEST",discountType:"fixed",discountValue:-10}
        })
        await expect(cart.validate()).rejects.toThrow()
    })

    test("calculate subtotal",()=>{
        const cart=new Cart({
            user:validUser(),
            items:[
                {...validItem,quantity:2,price:100},
                {product:validProduct(),name:"Mouse",quantity:3,price:50,image:"mouse.jpg"}
            ]
        })
        expect(cart.subtotal).toBe(350)
    })

    test("calculate itemCount",()=>{
        const cart=new Cart({
            user:validUser(),
            items:[
                {...validItem,quantity:2},
                {product:validProduct(),name:"Mouse",quantity:3,price:50,image:"mouse.jpg"}
            ]
        })
        expect(cart.itemCount).toBe(5)
    })

    test("no coupon",()=>{
        const cart=new Cart({user:validUser(),items:[{...validItem}]})
        expect(cart.discountAmount).toBe(0)
        expect(cart.total).toBe(200)
    })

    test("percentage discount",()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{...validItem}],
            coupon:{code:"SAVE10",discountType:"percentage",discountValue:10}
        })
        expect(cart.subtotal).toBe(200)
        expect(cart.discountAmount).toBe(20)
        expect(cart.total).toBe(180)
    })

    test("fixed discount",()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{...validItem}],
            coupon:{code:"OFF50",discountType:"fixed",discountValue:50}
        })
        expect(cart.discountAmount).toBe(50)
        expect(cart.total).toBe(150)
    })

    test("discount cannot exceed subtotal",()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{...validItem}],
            coupon:{code:"TEST",discountType:"fixed",discountValue:500}
        })
        expect(cart.discountAmount).toBe(200)
        expect(cart.total).toBe(0)
    })

    test("incomplete coupon",()=>{
        const cart=new Cart({
            user:validUser(),
            items:[{...validItem}],
            coupon:{code:"TEST"}
        })
        expect(cart.discountAmount).toBe(0)
        expect(cart.total).toBe(200)
    })
})