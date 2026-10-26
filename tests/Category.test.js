const Category=require("../models/Category")

describe("category tests",()=>{
    test("accepts valid data",async()=>{
        const category=new Category({
            name:"Electronics",
            description:"Electronic devices",
            image:"electronics.jpg"
        })
        await expect(category.validate()).resolves.toBeUndefined()
    })

    test("rejects missing name",async()=>{
        const category=new Category({
            description:"Electronic devices"
        })
        await expect(category.validate()).rejects.toThrow("Category name is required")
    })

    test("rejects name shorter than 2 characters",async()=>{
        const category=new Category({
            name:"A"
        })
        await expect(category.validate()).rejects.toThrow("at least 2 characters")
    })

    test("accepts name with exactly 2 characters",async()=>{
    const category=new Category({
        name:"TV"
    })
    await expect(category.validate()).resolves.toBeUndefined()
    })

    test("rejects name longer than 50 characters",async()=>{
        const category=new Category({
            name:"A".repeat(51)
        })
        await expect(category.validate()).rejects.toThrow("cannot exceed 50 characters")
    })

    test("accepts name with exactly 50 characters",async()=>{
    const category=new Category({
        name:"A".repeat(50)
    })
    await expect(category.validate()).resolves.toBeUndefined()
    })

    test("converts name to lowercase",()=>{
        const category=new Category({
            name:"Electronics"
        })
        expect(category.name).toBe("electronics")
    })

    test("removes spaces around name",()=>{
        const category=new Category({
            name:"  Electronics  "
        })
        expect(category.name).toBe("electronics")
    })

    test("removes spaces around description",()=>{
        const category=new Category({
            name:"Electronics",
            description:"  Electronic devices  "
        })
        expect(category.description).toBe("Electronic devices")
    })

    test("uses default description and image",()=>{
        const category=new Category({
            name:"Electronics"
        })
        expect(category.description).toBe("")
        expect(category.image).toBe("")
    })

    test("allows empty description and image",async()=>{
        const category=new Category({
            name:"Electronics",
            description:"",
            image:""
        })
        await expect(category.validate()).resolves.toBeUndefined()
    })

    test("rejects duplicate category name", async () => {
     const firstCategory = new Category({
    name: "Electronics"
     })
      const secondCategory = new Category({
      name: "Electronics"
     })
     await firstCategory.save()
     await expect(secondCategory.save()).rejects.toThrow()
    })
})
