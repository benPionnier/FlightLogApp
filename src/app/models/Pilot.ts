export class Pilot {
    public id: string;
    public firstName: string;
    public lastName: string;
    public licenseNumber: string;
    //public birthDay: Date;
    public birthDay: string;
    public flightLogs: any[];

    constructor({
        id="", 
        firstName="", 
        lastName="", 
        licenseNumber="", 
        birthDay="", 
        flightLogs=[]
    } = {}) {
        this.id = id;
        this.firstName = firstName;
        this.lastName = lastName;
        this.birthDay = birthDay;
        this.licenseNumber = licenseNumber;
        this.flightLogs = flightLogs;
    }

    public getFullName(): string {
        return `${this.firstName} ${this.lastName}`;
    }

    public static fromJson(json: any): Pilot {
        return new Pilot({
            id: json.id,
            firstName: json.firstName,
            lastName: json.lastName,
            // The API is not consistent on casing (birthDay / birthday) and may return a
            // full ISO datetime; <input type="date"> needs "yyyy-MM-dd".
            birthDay: (json.birthDay ?? json.birthday ?? '').slice(0, 10),
            licenseNumber: json.licenseNumber,
            flightLogs: json.flightLogs,
        });
    }
}