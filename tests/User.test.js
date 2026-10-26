const User=require("../models/User")
const bcryptjs=require("bcryptjs")

describe("user tests",()=>{
    test("accept vaild data",async()=>{
     const user=new User({
        username:"yara",
        email:"yarakhattab@gmail.com",
        password:"Yaraaa-4"
     })
      await expect(user.validate()).resolves.toBeUndefined()
    })

    test("rejects missing username",async () => {
    const user=new User({
        email:"yarakhattab@gmail.com",
        password:"Yaraaa-4"
    })
    await expect(user.validate()).rejects.toThrow()
   })

   test("rejects missing email",async () => {
    const user=new User({
        username:"yara",
        password:"Yaraaa-4"
    })
    await expect(user.validate()).rejects.toThrow()
   })

   test("rejects missing password",async () => {
    const user=new User({
        username:"yara",
        email:"yarakhattab@gmail.com",
    })
    await expect(user.validate()).rejects.toThrow()
   })
   
   test("rejects username shorter than 3 characters",async()=>{
     const user=new User({
            username:"ya",
            email:"yarakhattab@gmail.com",
            password: "Yaraaa-4"
        })
        await expect(user.validate()).rejects.toThrow()
    })

    test("converts username to lowercase",()=>{
        const user=new User({
            username:"YaraKhattab",
            email:"yarakhattab@gmail.com",
            password:"Yaraaa-4"
        })
        expect(user.username).toBe("yarakhattab")
    })

    test("removes spaces around username",()=>{
        const user=new User({
            username:"  yara  ",
            email:"yarakhattab@gmail.com",
            password:"Yaraaa-4"
        })
        expect(user.username).toBe("yara")
    })

    test("rejects username longer than 30 characters",async()=>{
        const user=new User({
            username:"yaraaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
            email:"yarakhattab@gmail.com",
            password:"Yaraaa-4"
        })
        await expect(user.validate()).rejects.toThrow()
    })

    test("rejects username with invalid characters",async()=>{
    const user=new User({
        username:"yara@123",
        email:"yarakhattab@gmail.com",
        password:"Yaraaa-4"
    })
    await expect(user.validate()).rejects.toThrow()
    })

    test("removes spaces around email",()=>{
    const user=new User({
        username:"yara",
        email:"  yara@example.com  ",
        password:"Yaraaa-4"
    })
    expect(user.email).toBe("yara@example.com")
   })

    test("rejects invalid email",async()=>{
        const user = new User({
            username:"yara",
            email:"yara-khattab",
            password:"Yaraaa-4"
        })
        await expect(user.validate()).rejects.toThrow("Enter a valid email")
    })

    test("rejects password shorter than 8 characters",async()=>{
        const user = new User({
            username:"yara",
            email:"yarakhattab@gmail.com",
            password:"Ab-1"
        })
        await expect(user.validate()).rejects.toThrow()
    })

    test("rejects password without uppercase letter", async () => {
        const user=new User({
            username:"yara",
            email:"yarakhattab@gmail.com",
            password:"yaraaa-4"
        })

        await expect(user.validate()).rejects.toThrow()
    })

    test("rejects password without lowercase letter",async()=>{
        const user=new User({
            username:"yara",
            email:"yarakhattab@gmail.com",
            password:"YARAAAA-4"
        })
        await expect(user.validate()).rejects.toThrow()
    })

    test("rejects password without a number",async()=>{
        const user=new User({
            username:"yara",
            email:"yarakhattab@gmail.com",
            password:"Yaraaaaa-"
        })
        await expect(user.validate()).rejects.toThrow()
    })

    test("rejects password without a special character",async()=>{
        const user=new User({
            username:"yara",
            email:"yarakhattab@gmail.com",
            password:"Yaraaaa4"
        })
        await expect(user.validate()).rejects.toThrow()
    })

    test("rejects invalid role",async()=>{
        const user=new User({
            username: "yara",
            email: "yarakhattab@gmail.com",
            password: "Yaraaa-4",
            role: "manager"
        })

        await expect(user.validate()).rejects.toThrow()
    })

    test("uses default role and verification status",()=>{
        const user=new User({
            username:"yara",
            email:"yarakhattab@gmail.com",
            password:"Yaraaa-4"
        })
        expect(user.role).toBe("customer")
        expect(user.isVerified).toBe(false)
    })
    test("removes spaces around phone",()=>{
        const user=new User({
            username:"yara",
            email:"yarakhattab@gmail.com",
            password:"Yaraaa-4",
            phone:"  01234567890  "
        })
        expect(user.phone).toBe("01234567890")
    })

    test("hashes password before saving",async()=>{
    const user=new User({
        username:"yara_hash",
        email:"yarakhattab@gmail.com",
        password:"Yaraaa-4"
    })
    await user.validate()
    await user.save()
    expect(user.password).not.toBe("Yaraaa-4")
    expect(await bcryptjs.compare("Yaraaa-4",user.password)).toBe(true)
   })
   test("rejects duplicate email",async()=>{
    const firstUser=new User({
        username:"yara1",
        email:"yarakhattab@gmail.com",
        password:"Yaraaa-4"
    })
    const secondUser=new User({
        username:"yara2",
        email:"yarakhattab@gmail.com",
        password:"Yaraaa-4"
    })
    await firstUser.save()
    await expect(secondUser.save()).rejects.toThrow()
   })
})
